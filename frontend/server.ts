/**
 * @file server.ts
 * @description Máy chủ Express tích hợp Vite (môi trường dev) và phục vụ tệp tĩnh (môi trường production).
 * Cung cấp API `/api/advisor` sử dụng Google GenAI SDK phía server để tư vấn chọn máy & công cụ kỹ thuật.
 * [BE-01] Purpose: Starts Express, the technical advisor API, and Vite or production SPA serving.
 * Related: TechnicalAdvisorModal.tsx calls /api/advisor; vite.config.ts and frontend build.
*/

import dotenv from 'dotenv';
import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { createAdminRouter } from './admin_page/server/adminRouter';

dotenv.config();

/**
 * [BE-01-S01] Purpose: Provides the  filename configuration or data used by this module.
 * Related: TechnicalAdvisorModal.tsx calls /api/advisor; vite.config.ts and frontend build.
 * File: server.ts.
 */
const __filename = fileURLToPath(import.meta.url);
/**
 * [BE-01-S02] Purpose: Provides the  dirname configuration or data used by this module.
 * Related: TechnicalAdvisorModal.tsx calls /api/advisor; vite.config.ts and frontend build.
 * File: server.ts.
 */
const __dirname = path.dirname(__filename);

/**
 * [BE-01-S03] Purpose: Provides the port configuration or data used by this module.
 * Related: TechnicalAdvisorModal.tsx calls /api/advisor; vite.config.ts and frontend build.
 * File: server.ts.
 */
const PORT = 3000;
/**
 * [BE-01-S04] Purpose: Provides the is production configuration or data used by this module.
 * Related: TechnicalAdvisorModal.tsx calls /api/advisor; vite.config.ts and frontend build.
 * File: server.ts.
 */
const isProduction = process.env.NODE_ENV === 'production';

/**
 * Khởi tạo Google GenAI client phía server với User-Agent theo chuẩn hướng dẫn.
 * Khóa API được đọc an toàn từ biến môi trường `GEMINI_API_KEY`.
 */
function createGenAIClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

/**
 * [BE-01-S05] Purpose: Defines the data contract for catalog summary item.
 * Related: TechnicalAdvisorModal.tsx calls /api/advisor; vite.config.ts and frontend build.
 * File: server.ts.
 */
interface CatalogSummaryItem {
  id: string;
  name: string;
  brand: string;
  category: string;
  price: number;
  powerSource: string;
  keySpecs: string;
}

/**
 * [BE-01-S06] Purpose: Defines the data contract for advisor request body.
 * Related: TechnicalAdvisorModal.tsx calls /api/advisor; vite.config.ts and frontend build.
 * File: server.ts.
 */
interface AdvisorRequestBody {
  query?: string;
  userLevel?: 'beginner' | 'diy' | 'pro';
  catalog?: CatalogSummaryItem[];
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  /**
   * API Tư vấn kỹ thuật chuyên sâu (/api/advisor)
   * Sử dụng mô hình `gemini-4-hydrogen` với `ThinkingLevel.HIGH` để phân tích nhu cầu thi công,
   * an toàn điện/cơ khí và gợi ý sản phẩm phù hợp từ danh mục hiện có.
   */
  app.post('/api/advisor', async (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as AdvisorRequestBody;
      const query = typeof body.query === 'string' ? body.query.trim() : '';

      if (!query) {
        res.status(400).json({
          error: 'Vui lòng nhập mô tả công việc hoặc yêu cầu kỹ thuật cần tư vấn.',
        });
        return;
      }

      const ai = createGenAIClient();
      if (!ai) {
        res.status(503).json({
          error:
            'Dịch vụ tư vấn AI chưa được cấu hình khóa API trên máy chủ. Bạn vẫn có thể sử dụng bộ lọc thông minh hoặc gọi Hotline 1800-6868 để gặp kỹ thuật viên.',
        });
        return;
      }

      const catalog = Array.isArray(body.catalog) ? body.catalog.slice(0, 20) : [];
      const userLevelLabel =
        body.userLevel === 'pro'
          ? 'Thợ chuyên nghiệp / Nhà thầu công trình'
          : body.userLevel === 'diy'
            ? 'Người dùng gia đình / Tự sửa chữa (DIY)'
            : 'Người mới bắt đầu / Người lớn tuổi cần máy dễ dùng, an toàn';

      const prompt = `
Khách hàng thuộc nhóm: ${userLevelLabel}
Nhu cầu cần tư vấn: "${query}"

Danh mục thiết bị hiện có tại GPA (Gia Phúc Ân) Tools (chỉ gợi ý các mã ID có trong danh sách này nếu phù hợp):
${JSON.stringify(catalog, null, 2)}

Hãy phân tích kỹ bài toán thực tế của khách hàng (vật liệu làm việc, tần suất sử dụng, yêu cầu an toàn, cân nặng cầm nắm, nguồn pin hay điện 220V, ngân sách), sau đó đưa ra khuyến nghị rõ ràng, dễ hiểu cho mọi lứa tuổi bằng tiếng Việt chuẩn xác.
`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'Bạn là Kỹ sư trưởng tư vấn thiết bị cơ khí & dụng cụ điện cầm tay tại cửa hàng GPA (Gia Phúc Ân) Tools. Luôn trả lời bằng tiếng Việt rõ ràng, mạch lạc, không dùng biệt ngữ khó hiểu, ưu tiên an toàn lao động và tư vấn trung thực theo đúng thông số kỹ thuật.',
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.HIGH,
          },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: {
                type: Type.STRING,
                description:
                  'Kết luận tư vấn ngắn gọn, dễ hiểu trong 2-3 câu dành cho khách hàng.',
              },
              technicalReasons: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description:
                  '3 đến 4 luận điểm kỹ thuật giải thích lý do nên chọn loại máy/công suất này.',
              },
              safetyNotes: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description:
                  '2 lưu ý an toàn và phụ kiện bảo hộ cần thiết khi sử dụng.',
              },
              recommendedIds: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description:
                  'Danh sách tối đa 3 mã id sản phẩm phù hợp nhất lấy chính xác từ danh mục đầu vào.',
              },
            },
            required: ['summary', 'technicalReasons', 'safetyNotes', 'recommendedIds'],
          },
        },
      });

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText);

      res.json({
        summary: parsed.summary || '',
        technicalReasons: Array.isArray(parsed.technicalReasons) ? parsed.technicalReasons : [],
        safetyNotes: Array.isArray(parsed.safetyNotes) ? parsed.safetyNotes : [],
        recommendedIds: Array.isArray(parsed.recommendedIds) ? parsed.recommendedIds : [],
      });
    } catch (error: unknown) {
      console.error('Lỗi khi gọi API tư vấn kỹ thuật:', error);
      const message =
        error instanceof Error
          ? error.message
          : 'Không thể xử lý yêu cầu tư vấn vào lúc này.';
      res.status(500).json({
        error: `Hệ thống tư vấn AI tạm thời gián đoạn (${message}). Vui lòng thử lại sau hoặc gọi kỹ thuật viên 1800-6868.`,
      });
    }
  });

  // Kiểm tra sức khỏe máy chủ
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'van-luc-tools-storefront' });
  });

  // Bộ định tuyến API Quản trị Admin GPA Tools (/api/admin/*)
  app.use('/api/admin', createAdminRouter());

  if (!isProduction) {
    // Trong chế độ phát triển, nhúng Vite middleware để phục vụ React + Tailwind trực tiếp trên cổng 3000
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Trong chế độ production, phục vụ tệp tĩnh đã build trong thư mục dist
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.join(distPath, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Không tìm thấy giao diện đã biên dịch.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GPA (Gia Phúc Ân) Tools Storefront đang chạy tại http://localhost:${PORT}`);
  });
}

startServer();
