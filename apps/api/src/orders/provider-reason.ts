// Only retain diagnostic vocabulary. A provider may echo credentials,
// customer text, identifiers or URLs in an otherwise valid JSON error.
const vocabulary = new Set(`
a an the is are was be has have had been your you this that of to for with on in at and or from
not no can cannot could can't do does don't please try again later choose another different
invalid valid incorrect wrong missing required unavailable available disabled enabled temporarily
active already exists duplicate pending running completed complete wait until failed failure
order orders creation create service services server busy overload overloaded maintenance
quantity minimum maximum min max less more than limit exceeded allowed must between per
link url post page profile public private group groups account restricted blocked supported support
comments comment count lines line content emoji emojis icon icons special characters contains
too many requests rate insufficient balance funds enough error found expired removed stopped
đơn hàng đặt tạo lỗi thất bại không thể được đã đang có chưa hoàn thành chờ vui lòng thử lại
sau hoặc chọn khác dịch vụ máy chủ quá tải tạm thời ngưng dừng bảo trì khóa đóng mở hết hạn
hỗ trợ hiện tại khả dụng hợp lệ sai thiếu cần nhập kiểm tra thông tin số lượng tối thiểu đa
giới hạn cho phép vượt dưới trên ít nhất nhiều hơn mỗi lần trùng liên kết đường dẫn bài viết
tài khoản công khai riêng tư nhóm bình luận nội dung dòng ký tự đặc biệt chứa cấm yêu cầu
tiền dư đủ hệ thống phút giờ giây ngày seconds minutes hours days
`.trim().split(/\s+/));

export function safeProviderReason(message: string, order: {link: string; comments: string | null}): string | null {
  if (!message.startsWith("PROVIDER_REJECTED:")) return null;
  let body = message.slice("PROVIDER_REJECTED:".length, 4114).normalize("NFC");
  for (const value of [order.link, ...(order.comments ?? "").split(/\r?\n/)]) {
    if (value?.trim()) body = body.replaceAll(value.trim().normalize("NFC"), " … ");
  }
  body = body.replace(/(?:https?:\/\/|www\.)\S+|\S+@\S+|<[^>]*>/giu, " … ")
    .replace(/(?:api[ _-]?key|password|token|secret|authorization|bearer|cookie|mật khẩu|comments?\s*[:=]|nội dung\s*[:=]).*/isu, " … ");
  const words = body.split(/\s+/).map(part => {
    const word = part.replace(/^[("']+|[.,!?;:)"']+$/g, "");
    return vocabulary.has(word.toLowerCase()) ? word : "…";
  });
  const text = words.join(" ").replace(/…(?: …)+/g, "…").trim();
  return text && text !== "…" ? text.slice(0,300) : null;
}
