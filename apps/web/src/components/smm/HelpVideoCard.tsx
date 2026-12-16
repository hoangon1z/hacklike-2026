import { Play } from 'lucide-react';

export function HelpVideoCard() {
  return (
    <section className="smm-card smm-side-card" aria-label="Hướng dẫn đặt dịch vụ bình luận">
      <div className="smm-side-card-header">
        <div className="smm-side-card-title">
          <span className="smm-icon-circle blue" aria-hidden="true"><Play size={14} fill="currentColor" /></span>
          <b>Hướng dẫn đặt dịch vụ bình luận</b>
        </div>
      </div>
      <div className="smm-video-body">
        <video className="smm-guide-video" aria-label="Video hướng dẫn đặt dịch vụ bình luận"
          controls playsInline preload="none" src="/guides/commenthuongdan-da-che-dau-trang.mp4" />
      </div>
    </section>
  );
}
