import { outcomeOf, record } from '../health/service-health.js';
import { buildParsePrompt } from './gemini.prompt.js';
import { groqParseJson, markAsFallback, withGroqFallback } from './groq.service.js';
import { resolveListingLocation, deriveZone, UNKNOWN_DISTRICT } from '../search/district.js';
import { fetchWithRetry, MIN_ATTEMPT_MS } from '../../utils/fetch-retry.js';
import { AiError, aiErrorFromResponse } from './gemini-errors.js';
import { usdToVndRate } from '../../config/currency.js';
import { splitAddress, ADDRESS_PLACEHOLDER } from '../../utils/street.js';
import { NEW_AMENITY_KEYS } from '../search/slang.dictionary.js';
import { OTHER_ZONE, PROPERTY_TYPES, PropertyType, Zone, inferPropertyType, roundLeaseMonths } from '../apartments/listing-taxonomy.js';
import { INCLUDED_SERVICES, IncludedService } from '../apartments/apartment.model.js';
import { toVnPhone } from '../../utils/validators.js';
import { extractPostTitle } from './post-title.js';

// Số nguyên dương trong khoảng cho phép, ngược lại undefined (AI có thể trả chuỗi/số âm/null)
const positiveInt = (value: unknown, max: number) => {
  const num = Math.round(Number(value));
  return Number.isFinite(num) && num > 0 && num <= max ? num : undefined;
};


/** Trường đặc thù Đà Nẵng (Story 7.2): chỉ nhận đúng kiểu & mã hợp lệ. */
function sanitizeMarketFields(ext: any) {
  const services = Array.isArray(ext.includedServices) ? ext.includedServices : [];
  return {
    pool: ext.pool === true,
    distanceToBeachM: ext.distanceToBeachM === 0 ? 0 : positiveInt(ext.distanceToBeachM, 100000),
    motorbikeParking: ext.motorbikeParking === true,
    // Story 8.5: tiện ích mới (AI trả boolean)
    ...Object.fromEntries(NEW_AMENITY_KEYS.map((key) => [key, ext[key] === true])),
    priceUsd: positiveInt(ext.priceUsd, 100000),
    minLeaseMonths: roundLeaseMonths(ext.minLeaseMonths), // Story 8.4: làm tròn lên mốc 1/3/6/12
    includedServices: INCLUDED_SERVICES.filter((code) => services.includes(code)),
  };
}

export interface IParsedApartmentData {
  title: string;
  price: number;
  address: string;
  street?: string; // Tên đường gửi khách (Story 8.3)
  houseNumber?: string;
  ward?: string;
  district: string;
  city: string;
  area?: number;
  propertyType: PropertyType;
  zone: Zone;
  bedrooms: number;
  bedroomsStated: boolean; // Story 20.1: tin có ghi rõ số PN không (bedrooms mặc định 1 không dùng để tách căn)
  bathrooms: number;
  buildingName?: string; // Story 20.1: tên tòa / số phòng — phân biệt các căn cùng tòa của cùng môi giới
  unitLabel?: string;
  furnishing: 'FULL' | 'BASIC' | 'EMPTY';
  elevator: boolean;
  allowPets: boolean;
  carParking: boolean;
  pcccStandard: boolean;
  pool: boolean;
  distanceToBeachM?: number;
  motorbikeParking: boolean;
  gym?: boolean; // Story 8.5
  bathtub?: boolean;
  riverView?: boolean;
  seaView?: boolean;
  sauna?: boolean;
  priceUsd?: number;
  minLeaseMonths?: number;
  includedServices: IncludedService[];
  fees?: {
    electricity?: number;
    water?: number;
    service?: number;
  };
  ownerContact: {
    name: string;
    phone: string;
  };
  needsReview: boolean;
  reviewReason?: string | null;
  confidence?: number | null; // Điểm tin cậy AI tự chấm 0–100 (Story 13.5)
}

export interface IParsedResult {
  isRentalListing: boolean;
  rejectReason: string | null;
  extracted?: IParsedApartmentData;
}

// Chuỗi AI trả (có thể null / số / rỗng) → chuỗi ≤ 60 ký tự hoặc undefined
const shortText = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim().slice(0, 60) : undefined);

/** Story 19.6: Studio = 0 phòng ngủ (`Number(x) || 1` từng biến 0 thành 1); chỉ mặc định 1 khi AI không trả số nguyên hợp lệ */
export function toBedrooms(value: unknown): number {
  const n = typeof value === 'string' && value.trim() === '' ? NaN : Number(value ?? NaN);
  return Number.isInteger(n) && n >= 0 && n <= 20 ? n : 1;
}

export class GeminiService {
  public static getApiKey(): string {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new AiError('AI_CONFIG'); // Thiếu GEMINI_API_KEY
    }
    return key;
  }

  public static getModel(): string {
    return process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  }

  /** Model dự phòng khi model chính quá tải (503 "high demand" / 429). Đặt GEMINI_FALLBACK_MODEL= (rỗng) để tắt. */
  public static getFallbackModel(): string | null {
    const fallback = process.env.GEMINI_FALLBACK_MODEL ?? 'gemini-3.5-flash';
    return fallback && fallback !== this.getModel() ? fallback : null;
  }

  /**
   * Bóc tách văn bản thô tiếng Việt thành JSON căn hộ chuẩn.
   * deadlineMs (Story 26.2): có người đang chờ (dán tin) → tổng thời gian gọi AI kể cả thử lại + model dự phòng không vượt mốc này.
   * Story 29.2: Gemini lỗi bất kỳ → tự chuyển sang Groq (nếu có GROQ_API_KEY), cùng prompt + cùng bước làm sạch, chung hạn chót.
   * Lỗi luôn là AiError (có mã + thông điệp tiếng Việt).
   */
  public static async parseRealEstatePost(rawText: string, { deadlineMs }: { deadlineMs?: number } = {}): Promise<IParsedResult> {
    const deadlineAt = deadlineMs ? Date.now() + deadlineMs : Infinity;
    const promptText = buildParsePrompt(rawText);
    return withGroqFallback(
      () => this.parseWithGemini(rawText, promptText, deadlineAt),
      async () => markAsFallback(this.sanitizeResult(await groqParseJson(promptText, deadlineAt), rawText))
    );
  }

  private static async parseWithGemini(rawText: string, promptText: string, deadlineAt: number): Promise<IParsedResult> {
    const apiKey = this.getApiKey();
    const model = this.getModel();

    const requestBody = {
      contents: [
        {
          parts: [{ text: promptText }],
        },
      ],
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.1, // Nhiệt độ thấp để đảm bảo kết quả trích xuất nhất quán
      },
    };

    // Mỗi lần gọi chờ tối đa 15 giây (8 giây hay bị vượt với bài dài lúc Google bận — log cào tin 26/11);
    // Gemini quá tải (429/503) hoặc timeout → tự thử lại 2 lần (sau 2s, 6s)
    const send = (modelName: string, retryDelaysMs?: number[]) =>
      fetchWithRetry(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent`,
        {
          method: 'POST',
          // API key gửi qua header thay vì query string (?key=) để không bị ghi vào log proxy/server
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
          body: JSON.stringify(requestBody),
        },
        15000,
        retryDelaysMs,
        deadlineAt
      );
    const hasTime = () => deadlineAt - Date.now() >= MIN_ATTEMPT_MS;
    const fallback = this.getFallbackModel();

    try {
      // Model chính vẫn quá tải sau các lần thử lại → chuyển sang model dự phòng (2 model hiếm khi cùng quá tải)
      // để tin Telegram/Zalo không bị mất khi Google quá tải tạm thời
      let response: Response;
      try {
        response = await send(model);
      } catch (err: any) {
        if (err.name !== 'AbortError' || !fallback || !hasTime()) throw err;
        response = await send(fallback, [3000]);
      }
      if ((response.status === 503 || response.status === 429) && fallback && hasTime()) {
        record('gemini', 'rate_limited', `${model} quá tải (HTTP ${response.status}) → dùng ${fallback}`);
        response = await send(fallback, [3000]);
      }

      if (!response.ok) {
        const errorText = await response.text();
        record('gemini', outcomeOf(response.status, errorText), `HTTP ${response.status}: ${errorText}`); // Story 16.8a
        throw aiErrorFromResponse(response.status, errorText);
      }
      record('gemini', 'ok');

      const data = (await response.json()) as any;
      const textOutput = data.candidates?.[0]?.content?.parts?.[0]?.text;

      let parsedJson: IParsedResult;
      try {
        parsedJson = JSON.parse(textOutput); // textOutput rỗng / JSON bị cắt dở → AI_BAD_OUTPUT
      } catch {
        record('gemini', 'error', 'AI trả JSON không hợp lệ');
        throw new AiError('AI_BAD_OUTPUT');
      }
      return this.sanitizeResult(parsedJson, rawText);
    } catch (err: any) {
      if (err instanceof AiError) throw err;
      if (err.name === 'AbortError') {
        record('gemini', 'error', 'Quá thời gian chờ');
        throw new AiError('AI_TIMEOUT');
      }
      record('gemini', 'error', String(err?.message || err)); // Lỗi mạng (DNS, mất kết nối…)
      throw new AiError('AI_ERROR');
    }
  }

  /**
   * Chuẩn hóa và bảo đảm dữ liệu đầu ra an toàn
   */
  private static sanitizeResult(data: any, rawText: string): IParsedResult {
    if (!data.isRentalListing) {
      return {
        isRentalListing: false,
        rejectReason: data.rejectReason || 'Bài viết không phải là tin cho thuê căn hộ/phòng trọ',
      };
    }

    const ext = data.extracted || {};
    const market = sanitizeMarketFields(ext);
    // Tin chỉ ghi giá USD → quy đổi ước tính theo tỷ giá cấu hình để căn vẫn lọc được theo giá VNĐ, Quản lý kiểm tra lại
    const priceFromUsd = !(Number(ext.price) > 0) && market.priceUsd ? Math.round((market.priceUsd * usdToVndRate()) / 100000) * 100000 : 0;
    const price = Number(ext.price) > 0 ? Number(ext.price) : priceFromUsd;
    // Story 14.1: chuẩn hóa về "0xxxxxxxxx" (tin hay ghi "0905.123.456", "+84 905…") → che số & khử trùng mới khớp
    const phone = toVnPhone(ext.ownerContact?.phone) ?? '';

    const location = resolveListingLocation(ext);
    const address = typeof ext.address === 'string' && ext.address.trim() ? ext.address.trim() : ADDRESS_PLACEHOLDER;
    const unknownDistrict = location.district === UNKNOWN_DISTRICT;
    // Story 8.4: khu vực tính bằng code (không để AI đoán); loại căn AI trả sai → đoán theo tiêu đề, không ra thì "Căn hộ" + cần kiểm tra
    const zone = location.city === 'Đà Nẵng' ? deriveZone({ ...location, address }) : OTHER_ZONE;
    const guessedType = PROPERTY_TYPES.includes(ext.propertyType) ? ext.propertyType : inferPropertyType(ext.title) || inferPropertyType(rawText);

    const needsReview = Boolean(ext.needsReview || price === 0 || priceFromUsd || !phone || unknownDistrict || !guessedType);
    const reviewReason =
      ext.reviewReason ||
      (price === 0
        ? 'Không tìm thấy mức giá cụ thể'
        : priceFromUsd
          ? `Giá VNĐ quy đổi từ ${market.priceUsd} USD (tỷ giá ${usdToVndRate()})`
          : !phone
            ? 'Không tìm thấy số điện thoại đầu mối'
            : unknownDistrict
              ? 'Chưa xác định được khu vực (quận)'
              : !guessedType
                ? 'Chưa rõ loại căn (tạm để Căn hộ)'
                : null);

    return {
      isRentalListing: true,
      rejectReason: null,
      extracted: {
        title: extractPostTitle(rawText) || ext.title || 'Căn hộ cho thuê',
        price,
        address,
        houseNumber: splitAddress(address).houseNumber,
        // AI hay để trống hoặc ghi cả số nhà vào street → tách lại bằng code
        street: splitAddress(typeof ext.street === 'string' ? ext.street : '').street || splitAddress(address).street,
        ...location, // district, ward, city đã chuẩn hóa theo Đà Nẵng
        zone,
        propertyType: guessedType || 'APARTMENT',
        area: ext.area ? Number(ext.area) : undefined,
        bedrooms: toBedrooms(ext.bedrooms),
        bedroomsStated: ext.bedroomsStated !== false, // AI không trả trường → coi như có ghi (giữ hành vi gộp cũ)
        bathrooms: Number(ext.bathrooms) || 1,
        buildingName: shortText(ext.buildingName),
        unitLabel: shortText(ext.unitLabel),
        furnishing: ['FULL', 'BASIC', 'EMPTY'].includes(ext.furnishing) ? ext.furnishing : 'BASIC',
        elevator: Boolean(ext.elevator),
        allowPets: Boolean(ext.allowPets),
        carParking: Boolean(ext.carParking),
        pcccStandard: Boolean(ext.pcccStandard),
        ...market,
        fees: {
          electricity: ext.fees?.electricity ? Number(ext.fees.electricity) : undefined,
          water: ext.fees?.water ? Number(ext.fees.water) : undefined,
          service: ext.fees?.service ? Number(ext.fees.service) : undefined,
        },
        ownerContact: {
          name: ext.ownerContact?.name || 'Chủ nhà',
          phone,
        },
        needsReview,
        reviewReason,
        // AI trả sai kiểu / ngoài khoảng → null (chế độ Bán tự động coi như chưa đủ tin cậy)
        confidence: typeof ext.confidence === 'number' && Number.isFinite(ext.confidence) ? Math.min(100, Math.max(0, Math.round(ext.confidence))) : null,
      },
    };
  }
}

