import type React from 'react';
import {
  GymDumbbellIcon,
  PopCalendarIcon,
  PopClipboardTextIcon,
  PopClockIcon,
  PopHeartBeatIcon,
  PopLayerIcon,
  PopMedalStarIcon,
  PopTagIcon,
  PopTrophyIcon,
  PopUserCheckIcon,
  ShieldSecurityIcon,
  type IconProps,
} from '@/components/ui/icons';

export type LandingIconComponent = React.ComponentType<IconProps>;

export interface TrainingGoalItem {
  code: string;
  slug: string;
  icon: LandingIconComponent;
  title: string;
  targetAudience: string;
  recommendation: string;
  prefillNote: string;
}

export interface CoreServiceItem {
  code: string;
  category: string;
  icon: LandingIconComponent;
  title: string;
  description: string;
  image: string;
}

export interface ConsultationStepItem {
  stepNumber: string;
  title: string;
  description: string;
}

export interface AmenityItem {
  code: string;
  icon: LandingIconComponent;
  title: string;
  description: string;
}

export const trainingGoals: TrainingGoalItem[] = [
  {
    code: '01',
    slug: 'nguoi-moi',
    icon: PopUserCheckIcon,
    title: 'NGƯỜI MỚI BẮT ĐẦU',
    targetAudience: 'Chưa quen máy móc, cần hướng dẫn form chuẩn và lộ trình dễ theo.',
    recommendation: 'Gói hội viên cơ bản hoặc kèm HLV giai đoạn đầu.',
    prefillNote:
      'Tôi là người mới bắt đầu tập gym, cần tư vấn gói cơ bản và hướng dẫn làm quen thiết bị.',
  },
  {
    code: '02',
    slug: 'giam-mo',
    icon: PopHeartBeatIcon,
    title: 'GIẢM MỠ SIẾT DÁNG',
    targetAudience: 'Đốt mỡ bền vững, cải thiện sức bền tim mạch và tỷ lệ hình thể.',
    recommendation: 'Kết hợp khu cardio, kháng lực và theo dõi định kỳ cùng HLV.',
    prefillNote:
      'Mục tiêu của tôi là giảm mỡ và cải thiện vóc dáng, cần tư vấn gói tập phù hợp.',
  },
  {
    code: '03',
    slug: 'tang-co',
    icon: PopTrophyIcon,
    title: 'TĂNG CƠ SỨC MẠNH',
    targetAudience: 'Cần khu tạ rời chuyên sâu, máy kháng lực đủ tải và chỉnh kỹ thuật.',
    recommendation: 'Gói hội viên dài hạn hoặc gói PT 1 kèm 1 theo dõi từng buổi.',
    prefillNote:
      'Mục tiêu của tôi là tăng cơ và sức mạnh, quan tâm gói hội viên hoặc kèm HLV 1 kèm 1.',
  },
  {
    code: '04',
    slug: 'trai-nghiem',
    icon: PopTagIcon,
    title: 'TẬP THỬ VÉ LẺ',
    targetAudience: 'Lịch trình bận rộn hoặc muốn trải nghiệm phòng tập trước khi đăng ký.',
    recommendation: 'Mua vé tập lẻ theo buổi trực tiếp tại quầy lễ tân.',
    prefillNote:
      'Tôi muốn ghé tham quan phòng tập, mua vé tập lẻ trải nghiệm hoặc xem gói ngắn hạn.',
  },
];

export const coreServices: CoreServiceItem[] = [
  {
    code: '01',
    category: 'TỰ TẬP',
    icon: GymDumbbellIcon,
    title: 'KHU MÁY & TẠ RỜI',
    description: 'Đầy đủ máy kháng lực, tạ rời, cardio và khu giãn cơ đồng bộ.',
    image:
      'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?auto=format&fit=crop&w=900&q=80',
  },
  {
    code: '02',
    category: 'HUẤN LUYỆN',
    icon: PopUserCheckIcon,
    title: 'HLV CÁ NHÂN 1 KÈM 1',
    description: 'Chỉnh kỹ thuật trực tiếp, theo dõi đủ từng buổi tập theo hợp đồng.',
    image:
      'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?auto=format&fit=crop&w=900&q=80',
  },
  {
    code: '03',
    category: 'LINH HOẠT',
    icon: PopTagIcon,
    title: 'VÉ TẬP LẺ THEO NGÀY',
    description: 'Mua vé trực tiếp tại quầy, trải nghiệm ngay không cần ràng buộc.',
    image:
      'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=900&q=80',
  },
  {
    code: '04',
    category: 'HỖ TRỢ',
    icon: PopClipboardTextIcon,
    title: 'TƯ VẤN TẠI QUẦY',
    description: 'Đo chỉ số, chọn đúng gói tập và kích hoạt hợp đồng minh bạch.',
    image:
      'https://images.unsplash.com/photo-1540497077202-7c8a3999166f?auto=format&fit=crop&w=900&q=80',
  },
];

export const consultationSteps: ConsultationStepItem[] = [
  {
    stepNumber: '01',
    title: 'XEM GÓI & HLV',
    description: 'Kiểm tra bảng giá niêm yết và chứng chỉ HLV công khai.',
  },
  {
    stepNumber: '02',
    title: 'ĐỂ LẠI LIÊN HỆ',
    description: 'Chọn mục tiêu và khung giờ để lễ tân chủ động gọi xác nhận.',
  },
  {
    stepNumber: '03',
    title: 'TƯ VẤN TẠI QUẦY',
    description: 'Tham quan phòng tập, chọn đúng gói và hoàn tất hồ sơ.',
  },
  {
    stepNumber: '04',
    title: 'TẬP & THEO DÕI',
    description: 'Check-in mỗi buổi, bảo lưu hoặc gia hạn linh hoạt khi cần.',
  },
];

export const amenities: AmenityItem[] = [
  {
    code: '01',
    icon: GymDumbbellIcon,
    title: 'THIẾT BỊ ĐA PHÂN KHU',
    description: 'Khu máy kháng lực, tạ rời, cardio và giãn cơ bảo trì định kỳ.',
  },
  {
    code: '02',
    icon: PopMedalStarIcon,
    title: 'CHỨNG CHỈ HLV CÔNG KHAI',
    description: 'Bằng cấp chuyên môn kiểm duyệt và hiển thị minh bạch trên web.',
  },
  {
    code: '03',
    icon: PopCalendarIcon,
    title: 'QUẢN LÝ BUỔI PT RÕ RÀNG',
    description: 'Ghi nhận từng buổi tập hoàn thành giúp kiểm soát tiến độ.',
  },
  {
    code: '04',
    icon: PopLayerIcon,
    title: 'GÓI TẬP & VÉ LẺ LINH HOẠT',
    description: 'Đa dạng gói tháng, gói kèm PT và vé tập lẻ theo ngày tại quầy.',
  },
  {
    code: '05',
    icon: ShieldSecurityIcon,
    title: 'VẬN HÀNH AN TOÀN',
    description: 'Không gian sạch sẽ, tủ đồ cá nhân an toàn và nội quy minh bạch.',
  },
  {
    code: '06',
    icon: PopClockIcon,
    title: 'MỞ CỬA 05:30 – 22:30',
    description: 'Hoạt động tất cả các ngày, dễ sắp xếp trước hoặc sau giờ làm.',
  },
];
