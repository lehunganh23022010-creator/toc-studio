import rawTabs from './tocRawTabs.json';
import type { BookProject, Chapter, Character, Faction, Scene, TimelineEvent } from '../types';

interface RawTab {
  tabId: string;
  tabName: string;
  kind: string;
  chapterId: string | null;
  nestingLevel?: number;
  parentTabName?: string | null;
  content: string;
  wordCount: number;
  comments: Array<{ author: string; text: string }>;
}

const TOC_DOC_ID = '1xwVqx0lDl3dvd30D5qNnPdX8bSqD9vGtLb9ydSbhXLk';

const TAB_META: Record<
  string,
  {
    title: string;
    status: Scene['status'];
    location: string;
    timeframe: string;
    characterIds: string[];
    povCharacterId?: string;
    notes: string;
  }
> = {
  't.0': {
    title: 'Chương 1: Gốc Ngọc Lan',
    status: 'editing',
    location: 'Làng Đông Xoa, Quảng Nam',
    timeframe: 'Khởi đầu truyện',
    characterIds: ['hung', 'mai'],
    povCharacterId: 'hung',
    notes: 'Mở đầu giàu hình ảnh gốc ngọc lan và không gian làng quê yên tĩnh trước biến cố.',
  },
  't.7g44c6ckad6b': {
    title: 'Lí do vào Sài Gòn',
    status: 'editing',
    location: 'Bờ sông & gốc ngọc lan — Đông Xoa',
    timeframe: 'Tuổi 12 — Cuối lớp Đệ Tứ',
    characterIds: ['hung', 'thu', 'bac', 'duoc', 'mai', 'thinh', 'ong-quang'],
    povCharacterId: 'hung',
    notes: 'Thẻ con của opening. Nhóm bạn nói chuyện tương lai dưới gốc ngọc lan; Hưng quyết định theo Thu & Bắc lên Sài Gòn học.',
  },
  't.wc4ljm88o8sx': {
    title: 'Thầy Khánh (Nhịp 1)',
    status: 'drafting',
    location: 'Trường trung học đệ nhất cấp Đông Xoa',
    timeframe: 'Thời niên thiếu',
    characterIds: ['hung', 'thay-khanh', 'bac', 'thu'],
    povCharacterId: 'hung',
    notes: 'Khắc họa không khí lớp học một buổi và dấu ấn của Thầy Khánh với thế hệ trẻ.',
  },
  't.ocyldjfvfpqm': {
    title: 'Nhịp 2 — Cơn mưa phương Nam',
    status: 'drafting',
    location: 'Làng Đông Xoa',
    timeframe: 'Chiều mưa',
    characterIds: ['hung', 'thu', 'bac'],
    povCharacterId: 'hung',
    notes: 'Đẩy cao nhịp cảm xúc và sự chuyển biến tâm lý giữa các nhân vật.',
  },
  't.ervwh1f5o1k5': {
    title: 'Tốt nghiệp',
    status: 'idea',
    location: 'Làng Đông Xoa',
    timeframe: 'Cuối bậc đệ nhất cấp',
    characterIds: ['hung', 'thu', 'bac', 'thay-khanh'],
    notes: 'Tab trống trên Google Doc — cần phác thảo cảnh chia tay trường cũ.',
  },
  't.wy5ys4f7sdfv': {
    title: 'Chuyển cấp',
    status: 'drafting',
    location: 'Làng Đông Xoa',
    timeframe: 'Sau kỳ thi',
    characterIds: ['hung', 'thu', 'bac'],
    povCharacterId: 'hung',
    notes: 'Bước ngoặt rời làng lên Sài Gòn học Đệ Tam.',
  },
  't.n85a0vy823hd': {
    title: 'Chiếc xe đạp 1 bánh',
    status: 'idea',
    location: 'Đường làng Đông Xoa',
    timeframe: 'Trước ngày đi',
    characterIds: ['hung', 'bac'],
    notes: 'Tab trống trên Google Doc — chi tiết gợi nhớ tuổi thơ.',
  },
  't.zgm7bqdzqzjx': {
    title: 'Từ chối lần 1',
    status: 'drafting',
    location: 'Gốc hoàng lan / Đông Xoa',
    timeframe: 'Trước chuyến đi Sài Gòn',
    characterIds: ['hung', 'thu'],
    povCharacterId: 'hung',
    notes: 'Mở đầu bằng hai câu thơ hoàng lan ngọc trắng.',
  },
  't.h7qerzz15gxr': {
    title: 'Quyết định ở trọ',
    status: 'drafting',
    location: 'Nhà Hưng — Đông Xoa',
    timeframe: 'Đêm trước khi lên tàu',
    characterIds: ['hung', 'ong-quang', 'mai'],
    povCharacterId: 'hung',
    notes: 'Chuẩn bị hành lý rời quê; cây ngọc lan và những ngôi sao điều ước của bé Mai.',
  },
  't.x02wsynawym2': {
    title: 'Chương 2: Trở lại Sài Gòn',
    status: 'editing',
    location: 'Ga Sài Gòn',
    timeframe: 'Sáng sớm sau chuyến tàu đêm',
    characterIds: ['hung', 'thu', 'bac', 'tuan-anh', 'bac-phuong'],
    povCharacterId: 'hung',
    notes: 'Sự đối lập giữa Đông Xoa tĩnh lặng và Sài Gòn vội vã; xuất hiện anh Tuấn Anh (QLVNCH).',
  },
  't.hlqb8sb2jx0s': {
    title: 'Thẻ 20',
    status: 'idea',
    location: 'Sài Gòn',
    timeframe: 'Chưa xác định',
    characterIds: ['hung'],
    notes: 'Tab trống trên Google Doc — sẵn sàng để đặt tên và phác thảo.',
  },
  't.m6byqns4rkjz': {
    title: 'Thẻ 21',
    status: 'idea',
    location: 'Sài Gòn',
    timeframe: 'Chưa xác định',
    characterIds: ['hung'],
    notes: 'Tab trống trên Google Doc — sẵn sàng để đặt tên và phác thảo.',
  },
};

export function createSeedProjects(): BookProject[] {
  const now = new Date().toISOString();

  const chapters: Chapter[] = [
    {
      id: 'ch-1',
      number: 1,
      title: 'Gốc Ngọc Lan',
      summary: 'Tuổi thơ ở làng Đông Xoa, lớp học của thầy Khánh, kỳ thi chuyển cấp và quyết định rời quê.',
      targetWords: 25000,
      order: 0,
    },
    {
      id: 'ch-2',
      number: 2,
      title: 'Trở lại Sài Gòn',
      summary: 'Chuyến tàu đêm vào phương Nam, sân ga Sài Gòn, cuộc gặp gỡ Tuấn Anh và những ngày đầu nơi phố thị.',
      targetWords: 35000,
      order: 1,
    },
  ];

  const factions: Faction[] = [
    {
      id: 'fac-1a',
      code: '1A',
      name: 'Cách mạng — Lý tưởng thật sự',
      nameEn: 'Revolutionary — True Idealists',
      description: 'Người chiến sĩ cộng sản mang lý tưởng thật sự vì độc lập và nhân dân.',
      color: '#9A4435',
    },
    {
      id: 'fac-1b',
      code: '1B',
      name: 'Cách mạng — Tư tưởng phản chiến',
      nameEn: 'Revolutionary — Anti-war Voice',
      description: 'Người chiến sĩ cộng sản mang trăn trở nhân bản và tư tưởng phản chiến.',
      color: '#B56B45',
    },
    {
      id: 'fac-2',
      code: '2',
      name: 'Quân đội Việt Nam Cộng Hòa',
      nameEn: 'ARVN — Caught by History',
      description: 'Những người lính trẻ bị cuốn vào vòng xoáy bởi ép buộc của thời thế.',
      color: '#526C78',
    },
    {
      id: 'fac-3',
      code: '3',
      name: 'Quân đội Hoa Kỳ tại miền Nam',
      nameEn: 'U.S. Forces in South Vietnam',
      description: 'Tuyến nhân vật ngoại quốc hiện diện giữa chiến tranh miền Nam.',
      color: '#6C735F',
    },
    {
      id: 'fac-4',
      code: '4',
      name: 'Tầng lớp trí thức mới',
      nameEn: 'New Intellectual Class',
      description: 'Thế hệ học sinh, sinh viên, trí thức trưởng thành giữa giao thời.',
      color: '#4B6B58',
    },
    {
      id: 'fac-5',
      code: '5',
      name: 'Trí thức cũ mất mát do chuyển giao',
      nameEn: 'Old Intellectuals in Transition',
      description: 'Những người mang nhiều tổn thất, giằng xé khi thời cuộc đổi thay.',
      color: '#7D6652',
    },
    {
      id: 'fac-6',
      code: '6',
      name: 'Tầng lớp bình dân trong chiến tranh',
      nameEn: 'Ordinary People in Wartime',
      description: 'Người dân làng quê và phố thị chịu nhiều hoạn nạn nhưng giàu tình nghĩa.',
      color: '#8C7A6B',
    },
  ];

  const characters: Character[] = [
    {
      id: 'hung',
      name: 'Hưng',
      role: 'Nhân vật chính (đứng thứ ba môn Toán kỳ thi Đệ Tam)',
      factionId: 'fac-1b',
      summary: 'Con nhà có điều kiện miền Nam Việt Nam, anh trai ruột (Thịnh) tham gia QLVNCH. Trầm lặng, mang theo ký ức gốc ngọc lan Đông Xoa lên Sài Gòn.',
      arc: 'Từ cậu học trò tuổi 12 mộng mơ đến người chiến sĩ mang tư tưởng phản chiến.',
      noteFromDoc: 'Nhân vật chính',
      isProtagonist: true,
      isStarterFive: true,
    },
    {
      id: 'thu',
      name: 'Út Thu',
      role: 'Thủ khoa đầu trường Gia Long',
      factionId: 'fac-4',
      summary: 'Cô bạn thông minh, chu đáo, bình tĩnh với mái tóc dài ngang hông buộc bằng sợi dây vải cũ.',
      arc: 'Muốn học để đi thật xa và thoát khỏi cái nghèo.',
      isStarterFive: true,
    },
    {
      id: 'bac',
      name: 'Bắc',
      role: 'Bạn thân của Hưng & Thu',
      factionId: 'fac-4',
      summary: 'Hồn nhiên, nhanh nhẹn, luôn là người phá vỡ không khí im lặng và háo hức với Sài Gòn.',
      arc: 'Cầu nối đưa nhóm bạn chạm tới những góc nhìn khác nhau của thành phố.',
      isStarterFive: true,
    },
    {
      id: 'duoc',
      name: 'Được',
      role: '1 trong 5 nhân vật khởi đầu · Em trai anh Sản',
      factionId: 'fac-6',
      summary: 'Con nhà nghèo vùng quê Quảng Nam, anh trai ruột (Anh Sản) bỏ nhà đi theo cách mạng từ hai năm trước.',
      arc: 'Không muốn đi lính vì sợ phải đứng khác chiến tuyến với anh Hai mình.',
      noteFromDoc: '1 trong 5 nhân vật khởi đầu',
      isStarterFive: true,
    },
    {
      id: 'thinh',
      name: 'Thịnh',
      role: 'Anh trai ruột của Hưng · Quân nhân QLVNCH',
      factionId: 'fac-2',
      summary: 'Con nhà có điều kiện miền Nam, rớt tú tài và gia đình không lo được giấy miễn nhập ngũ nên phải vào quân đội.',
      arc: 'Thời cuộc xô đẩy; em trai ruột lại đi theo phía quân giải phóng.',
      noteFromDoc: 'Anh trai ruột Hưng',
      isStarterFive: true,
    },
    {
      id: 'anh-san',
      name: 'Anh Sản',
      role: 'Anh trai ruột của Được · Quân giải phóng',
      factionId: 'fac-1a',
      summary: 'Con nhà nghèo vùng quê Quảng Nam, rời làng đi theo cách mạng từ hai năm trước.',
      arc: 'Người chiến sĩ cộng sản mang lý tưởng thật sự.',
      noteFromDoc: 'Tab VNDCCH → Lý tưởng',
    },
    {
      id: 'tuan-anh',
      name: 'Tuấn Anh',
      role: 'Quân nhân trẻ QLVNCH',
      factionId: 'fac-2',
      summary: 'Cứng cỏi trong bộ quân phục rằn ri và mũ nồi đỏ thẫm, phong thái ga lăng, rành đường phố và tiệm sách cũ Sài Gòn.',
      arc: 'Đại diện cho lớp người trẻ bị đặt vào guồng quay quân ngũ thời chiến.',
    },
    {
      id: 'thay-khanh',
      name: 'Thầy Khánh',
      role: 'Thầy giáo làng Đông Xoa',
      factionId: 'fac-5',
      summary: 'Người thầy gieo những hạt mầm tư tưởng và nhân cách ở trường trung học đệ nhất cấp.',
      arc: 'Chứng nhân của tầng lớp trí thức cũ trước sự đổi thay của đất nước.',
    },
    {
      id: 'mai',
      name: 'Bé Mai',
      role: 'Nhân vật quê nhà',
      factionId: 'fac-6',
      summary: 'Gắn liền với chiếc nhẫn cỏ, hạc giấy và những ngôi sao điều ước treo trên tán cây.',
      arc: 'Ký ức trong trẻo neo giữ tâm hồn Hưng về làng Đông Xoa.',
    },
    {
      id: 'ong-quang',
      name: 'Ông Quang / Cha Hưng',
      role: 'Cha của Hưng & Thịnh',
      factionId: 'fac-6',
      summary: 'Từng chạy vạy khắp nơi xin miễn nhập ngũ cho Thịnh nhưng bất thành; dặn Hưng đừng dây vào chiến tranh dẫu là bên nào.',
      arc: 'Sự chở che thầm lặng và nỗi lo lắng của người cha trước thời thế.',
    },
    {
      id: 'bac-phuong',
      name: 'Bác Phương',
      role: 'Người quen ở Sài Gòn',
      factionId: 'fac-5',
      summary: 'Được nhắc tới qua lời Tuấn Anh — người gửi gắm và dẫn dắt nhóm học sinh mới lên Sài Gòn.',
      arc: 'Cầu nối giữa thế hệ cũ và nhóm bạn trẻ.',
    },
  ];

  const sceneTabs = (rawTabs as RawTab[]).filter((t) => t.kind === 'scene');
  const scenes: Scene[] = sceneTabs.map((t, idx) => {
    const meta = TAB_META[t.tabId] ?? {
      title: t.tabName,
      status: t.wordCount > 0 ? 'drafting' : 'idea',
      location: 'Sài Gòn',
      timeframe: '',
      characterIds: ['hung'],
      notes: '',
    };
    return {
      id: `sc-${t.tabId}`,
      chapterId: t.chapterId ?? 'ch-1',
      tabId: t.tabId,
      tabName: t.tabName,
      parentTabName: t.parentTabName ?? undefined,
      nestingLevel: t.nestingLevel ?? 0,
      title: meta.title,
      content: t.content,
      status: meta.status,
      order: idx,
      location: meta.location,
      timeframe: meta.timeframe,
      povCharacterId: meta.povCharacterId,
      characterIds: meta.characterIds,
      notes: meta.notes,
      comments: t.comments.map((c, cIdx) => ({
        id: `cmt-${t.tabId}-${cIdx}`,
        author: c.author,
        role: 'author' as const,
        text: c.text,
        createdAt: now,
      })),
      updatedAt: now,
      syncedAt: now,
      dirty: false,
    };
  });

  const timeline: TimelineEvent[] = [
    {
      id: 'tl-1',
      dateLabel: 'Khởi đầu',
      location: 'Làng Đông Xoa, Quảng Nam',
      title: 'Ký ức dưới gốc ngọc lan',
      description: 'Giới thiệu không gian tĩnh lặng mùi đất ẩm và hương bồ kết ở làng quê miền Trung.',
      sceneId: 'sc-t.0',
      order: 0,
    },
    {
      id: 'tl-1b',
      dateLabel: 'Tuổi 12 — Đệ Tứ',
      location: 'Bờ sông & gốc ngọc lan — Đông Xoa',
      title: 'Lí do vào Sài Gòn',
      description: 'Dưới gốc ngọc lan, nhóm bạn (Hưng, Thu, Bắc, Được, Mai) bàn chuyện tương lai; Hưng quyết định theo Thu và Bắc lên Sài Gòn học.',
      sceneId: 'sc-t.7g44c6ckad6b',
      order: 1,
    },
    {
      id: 'tl-2',
      dateLabel: 'Thời trung học',
      location: 'Trường đệ nhất cấp Đông Xoa',
      title: 'Những giờ học của thầy Khánh',
      description: 'Tình thầy trò, bạn bè và những dự cảm đầu tiên về thế giới rộng lớn ngoài lũy tre làng.',
      sceneId: 'sc-t.wc4ljm88o8sx',
      order: 1,
    },
    {
      id: 'tl-3',
      dateLabel: 'Bước ngoặt',
      location: 'Làng Đông Xoa',
      title: 'Kỳ thi chuyển cấp & Từ chối lần 1',
      description: 'Thu đỗ thủ khoa trường Gia Long, Hưng đứng thứ ba môn Toán — mở ra hành trình rời quê.',
      sceneId: 'sc-t.wy5ys4f7sdfv',
      order: 2,
    },
    {
      id: 'tl-4',
      dateLabel: 'Trước ngày đi',
      location: 'Nhà Hưng — Đông Xoa',
      title: 'Quyết định ở trọ tại Sài Gòn',
      description: 'Hưng xếp va-li da và ngoái lại tán cây treo những ngôi sao điều ước của bé Mai.',
      sceneId: 'sc-t.h7qerzz15gxr',
      order: 3,
    },
    {
      id: 'tl-5',
      dateLabel: 'Bình minh',
      location: 'Ga Sài Gòn',
      title: 'Chuyến tàu đêm cập bến Sài Gòn',
      description: 'Sau hơn 25 giờ ngồi tàu, Hưng, Thu và Bắc gặp Tuấn Anh trong bộ quân phục rằn ri đón ở sân ga.',
      sceneId: 'sc-t.x02wsynawym2',
      order: 4,
    },
  ];

  const totalWords = scenes.reduce(
    (sum, s) => sum + (s.content.trim() ? s.content.trim().split(/\s+/).length : 0),
    0
  );

  return [
    {
      id: 'proj-toc',
      title: 'Tóc',
      subtitle: 'Tiểu thuyết lịch sử · Làng Đông Xoa → Sài Gòn',
      author: 'hung anh le',
      genre: 'Tiểu thuyết lịch sử',
      coverUrl: './toc-cover.jpg',
      googleDocId: TOC_DOC_ID,
      googleDocUrl: `https://docs.google.com/document/d/${TOC_DOC_ID}/edit`,
      targetWords: 60000,
      dailyGoalWords: 800,
      todayWords: Math.min(480, totalWords),
      streakDays: 4,
      chapters,
      scenes,
      factions,
      characters,
      timeline,
      lastSyncedAt: now,
      createdAt: now,
      updatedAt: now,
    },
  ];
}
