import { decodePlusCode, resolveMapCoordinates } from '../../utils/google-maps.js';
import { normalizeText } from '../../utils/address-text.js';
import { outcomeOf, record } from '../health/service-health.js';
import { inDanang } from './landmarks.data.js';
import { throttled } from './street-geocoder.js';
import { deriveZone } from './district.js';
import { OTHER_ZONE, Zone } from '../apartments/listing-taxonomy.js';

export interface GeoPlace {
  label: string;
  detail?: string;
  coordinates: [number, number]; // [kinh độ, vĩ độ]
  source: 'OSM' | 'GOOGLE_LINK' | 'PLUS_CODE';
  street?: string; // Story 21.1: điền sẵn ô form khi chọn gợi ý
  ward?: string;
  zone?: Zone;
  extent?: [number, number, number, number]; // Story 23.2: khung bao đoạn đường [minLng, minLat, maxLng, maxLat] → canh bản đồ vừa con đường
}

const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';
const DANANG_VIEWBOX = '107.90,16.25,108.40,15.80';
const PLUS_CODE = /^[23456789CFGHJMPQRVWX]{4,8}\+[23456789CFGHJMPQRVWX]{2,3}(?:\s|$)/i;
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const CACHE_MAX = 300;
const BUSY = { status: 503, message: 'Dịch vụ bản đồ đang bận, thử lại sau vài giây' };

// Cache trong bộ nhớ: nhiều người hay tìm cùng tên đường / tòa → không gọi lại Nominatim / Photon (chính sách bắt buộc cache)
const cache = new Map<string, { at: number; places: GeoPlace[] }>();

async function askNominatim(query: string): Promise<GeoPlace[]> {
  const params = new URLSearchParams({ q: query, format: 'jsonv2', limit: '5', countrycodes: 'vn', viewbox: DANANG_VIEWBOX, bounded: '1' });
  try {
    const res = await fetch(`${NOMINATIM_URL}?${params}`, {
      headers: { 'User-Agent': process.env.NOMINATIM_USER_AGENT || 'RoomMaster-Danang/1.0', 'Accept-Language': 'vi' },
      signal: AbortSignal.timeout(4000),
    });
    record('nominatim', outcomeOf(res.status), res.ok ? undefined : `HTTP ${res.status}`);
    if (!res.ok) throw BUSY;
    const hits = (await res.json()) as { name?: string; display_name: string; lon: string; lat: string }[];
    return hits
      .map((hit) => {
        const [first, ...rest] = hit.display_name.split(', ');
        return {
          label: hit.name || first,
          detail: rest.filter((part) => part !== 'Việt Nam' && !/^\d+$/.test(part)).slice(0, 3).join(', ') || undefined,
          coordinates: [Number(Number(hit.lon).toFixed(6)), Number(Number(hit.lat).toFixed(6))] as [number, number],
          source: 'OSM' as const,
        };
      })
      .filter((place) => inDanang(place.coordinates));
  } catch (err) {
    if (err === BUSY) throw err;
    record('nominatim', 'error', 'Mất kết nối / quá 4 giây');
    throw BUSY;
  }
}

/**
 * Story 20.4: ô tìm trên bản đồ "Đặt vị trí chính xác". Kết quả CHỈ để di chuyển bản đồ — vị trí lưu vẫn là ghim người dùng xác nhận.
 * - Link Google Maps → giải mã (chính xác tới nóc nhà);
 * - Plus Code ("36FF+WH Đà Nẵng") → giải mã tại chỗ;
 * - Chữ → OSM Nominatim qua hàng đợi chung 1 req/s. Chính sách Nominatim CẤM gợi ý theo từng phím → client chỉ gọi khi bấm Tìm.
 */
export async function searchPlaces(query: string): Promise<GeoPlace[]> {
  const text = query.trim();
  if (/^https?:\/\//i.test(text)) {
    const coordinates = await resolveMapCoordinates(text);
    return coordinates ? [{ label: 'Vị trí theo link Google Maps', coordinates, source: 'GOOGLE_LINK' }] : [];
  }
  if (PLUS_CODE.test(text)) {
    const coordinates = decodePlusCode(text);
    return coordinates && inDanang(coordinates) ? [{ label: `Plus Code ${text.split(/\s/)[0].toUpperCase()}`, coordinates, source: 'PLUS_CODE' }] : [];
  }

  return cached(`search:${normalizeText(text)}`, () => throttled(() => askNominatim(`${text}, Đà Nẵng`)));
}

async function cached(key: string, load: () => Promise<GeoPlace[]>) {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.places;
  const places = await load();
  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value!); // Bỏ mục cũ nhất
  cache.set(key, { at: Date.now(), places });
  return places;
}

// ---------- Story 21.1: gợi ý địa chỉ khi gõ (Photon — dữ liệu OSM, cho phép gợi ý theo từng phím; Nominatim thì cấm) ----------
const PHOTON_URL = 'https://photon.komoot.io/api/';
const PHOTON_BBOX = '107.90,15.80,108.40,16.25'; // minLon,minLat,maxLon,maxLat — Đà Nẵng gồm cả Hội An
const DANANG_CENTER = [108.222, 16.054]; // [lon, lat] — ưu tiên kết quả gần trung tâm
const SUGGEST_BUSY = { status: 503, message: 'Dịch vụ gợi ý địa chỉ đang bận, hãy nhập tay hoặc đặt ghim trên bản đồ' };

export interface PhotonFeature {
  geometry: { coordinates: [number, number] };
  properties: { name?: string; street?: string; housenumber?: string; district?: string; locality?: string; city?: string; osm_key?: string; extent?: number[] };
}

/** 1 kết quả Photon → gợi ý. Đường: tên đường = name bỏ chữ "Đường"; Photon để TÊN PHƯỜNG ở `district`. Ngoài Đà Nẵng → null. */
export function toGeoPlace({ geometry, properties: p }: PhotonFeature): GeoPlace | null {
  const coordinates: [number, number] = [Number(geometry.coordinates[0].toFixed(6)), Number(geometry.coordinates[1].toFixed(6))];
  if (!inDanang(coordinates)) return null;
  const street = (p.osm_key === 'highway' ? p.name : p.street)?.replace(/^đường\s+/i, '');
  const label = p.housenumber && p.street ? `${p.housenumber} ${p.street}` : p.name || street;
  if (!label) return null;
  const zone = deriveZone({ ward: p.district, address: p.locality, district: p.district });
  // Photon trả extent dạng [minLon, maxLat, maxLon, minLat] → chuẩn hóa [minLng, minLat, maxLng, maxLat]
  const [west, north, east, south] = p.extent?.length === 4 ? p.extent : [];
  return {
    ...(p.extent?.length === 4 && { extent: [west, south, east, north] as [number, number, number, number] }),
    label,
    detail: [p.district, p.city].filter(Boolean).join(' · ') || undefined,
    coordinates,
    source: 'OSM',
    street,
    ward: p.district,
    zone: zone === OTHER_ZONE ? undefined : zone, // "Khác" bắt chọn quận → không tự điền
  };
}

/**
 * Đổi nguồn gợi ý (VD Google Places) chỉ cần sửa hàm này. Không gửi thông tin chủ nhà — chỉ chuỗi người dùng gõ.
 * Story 23.2 `kind = 'street'` (trang Bản đồ): chỉ đường / kiệt / số nhà (`layer`) + ưu tiên gần tâm Đà Nẵng → gợi ý đúng tên đường;
 * ô tìm trong form thêm căn giữ mặc định (cả tòa nhà, địa điểm).
 */
export function suggestPlaces(query: string, kind?: 'street'): Promise<GeoPlace[]> {
  const text = query.trim();
  return cached(`suggest:${kind ?? 'all'}:${normalizeText(text)}`, async () => {
    const params = new URLSearchParams({ q: text, limit: '8', bbox: PHOTON_BBOX }); // Không gửi `lang`: Photon công cộng không nhận "vi"
    if (kind === 'street') {
      params.append('layer', 'street');
      params.append('layer', 'house');
      params.set('lat', String(DANANG_CENTER[1]));
      params.set('lon', String(DANANG_CENTER[0]));
    }
    const res = await fetch(`${PHOTON_URL}?${params}`, {
      headers: { 'User-Agent': process.env.NOMINATIM_USER_AGENT || 'RoomMaster-Danang/1.0' },
      signal: AbortSignal.timeout(3000),
    }).catch(() => null);
    if (!res?.ok) throw SUGGEST_BUSY;
    const { features = [] } = (await res.json()) as { features?: PhotonFeature[] };
    // Photon trả nhiều đoạn của cùng 1 con đường → gộp theo tên + phường, tối đa 6 gợi ý
    const places: GeoPlace[] = [];
    for (const place of features.map(toGeoPlace)) {
      if (place && !places.some((p) => p.label === place.label && p.detail === place.detail)) places.push(place);
    }
    return places.slice(0, 6);
  });
}
