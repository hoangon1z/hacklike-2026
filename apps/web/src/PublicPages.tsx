import { BrandLogo } from './BrandLogo';
import { platforms } from './platforms';
import './public-pages.css';

type Page = {
  path: string;
  title: string;
  description: string;
  sections: [string,string][];
  service?: string;
};

const guidance: Record<string, [string,string][]> = {
  Facebook: [
    ['Bài viết hay trang cá nhân?', 'Để kiểm tra lượt thích hoặc cảm xúc, mở riêng bài viết bằng cách chọn thời gian đăng rồi sao chép địa chỉ. Đường dẫn đến Fanpage hoặc hồ sơ đưa người xem tới cả trang, nên chỉ dùng khi dịch vụ yêu cầu đúng loại liên kết đó.'],
    ['Chia số lượt cho nhiều cảm xúc', 'Nếu dịch vụ cho phép chọn ba cảm xúc và bạn nhập 1.000 lượt, hệ thống chia lần lượt 334, 333 và 333. Với nhiều đường dẫn, con số bạn nhập áp dụng cho từng bài. Kiểm tra tổng giá vì đơn giá các loại cảm xúc có thể khác nhau.'],
  ],
  TikTok: [
    ['Phân biệt tim, lượt xem và theo dõi', 'Tim và lượt xem gắn với từng video. Người theo dõi gắn với hồ sơ. Khi sao chép liên kết từ nút Chia sẻ, hãy mở lại trên trình duyệt và kiểm tra tên kênh cùng video đang hiển thị.'],
    ['Khi nào nên dùng liên kết livestream?', 'Dùng đường dẫn phiên phát nếu mã dịch vụ yêu cầu livestream. Một video phát lại và một phiên đang trực tiếp là hai nội dung khác nhau. Kiểm tra thời gian bắt đầu trước khi hẹn giờ.'],
  ],
  Instagram: [
    ['Phân biệt bài đăng và Reels', 'Liên kết có phần /p/ thường dẫn tới bài đăng, còn /reel/ dẫn tới video ngắn. Khi chọn lượt xem, kiểm tra mã dịch vụ có hỗ trợ định dạng video đó.'],
    ['Kiểm tra quyền xem', 'Mở liên kết trong cửa sổ riêng tư để kiểm tra nội dung có hiển thị khi chưa đăng nhập. Nếu bài chỉ dành cho người theo dõi đã được duyệt, hãy kiểm tra điều kiện truy cập trước khi tiếp tục.'],
  ],
  YouTube: [
    ['Đọc đúng địa chỉ video và kênh', 'Video thường có dạng watch?v=… hoặc youtu.be/…, còn Shorts có phần /shorts/. Với dịch vụ đăng ký kênh, hãy dùng trang kênh thay vì một video đại diện.'],
    ['Theo dõi kết quả', 'Ghi lại số liệu và thời gian trước khi đặt. Khi đối chiếu, dùng cùng một video và cùng loại chỉ số. Trạng thái xử lý trong tài khoản không phải là báo cáo thời gian xem của YouTube Studio.'],
  ],
  Telegram: [
    ['Kênh, nhóm và tin nhắn', 'Địa chỉ t.me/tenkenh trỏ tới kênh. Địa chỉ có thêm số thứ tự ở cuối thường trỏ tới một tin nhắn. Hãy kiểm tra đúng tin nhắn trước khi chọn lượt xem hoặc cảm xúc.'],
    ['Chọn nhóm cảm xúc', 'Một số mã dịch vụ gồm nhiều biểu cảm trong cùng một nhóm. Xem danh sách biểu cảm được hiển thị khi chọn mã. Không dùng đường dẫn mời riêng tư nếu dịch vụ yêu cầu tin nhắn công khai.'],
  ],
  X: [
    ['Bài đăng gốc và bài trích dẫn', 'Địa chỉ có /status/ kèm mã số trỏ tới một bài đăng. Khi một bài có trích dẫn, hãy mở đúng bài muốn theo dõi và đối chiếu tên tác giả trước khi sao chép.'],
    ['Theo dõi tài khoản', 'Dùng đường dẫn hồ sơ cho dịch vụ theo dõi. Nếu vừa đổi tên người dùng, hãy lấy liên kết mới trực tiếp từ hồ sơ rồi kiểm tra lại trước khi gửi.'],
  ],
  Threads: [
    ['Bài gốc và phản hồi', 'Một chuỗi có thể có nhiều phản hồi của cùng tác giả. Dùng menu chia sẻ của chính bài cần chọn và so sánh dòng đầu tiên sau khi mở liên kết.'],
    ['Hồ sơ Threads', 'Khi chọn theo dõi, kiểm tra đường dẫn mở đúng hồ sơ Threads. Tên tài khoản có thể trùng với Instagram nhưng hai đường dẫn dùng cho hai nền tảng khác nhau.'],
  ],
  Shopee: [
    ['Chọn trang gian hàng', 'Mở sản phẩm, chọn Xem shop và sao chép liên kết từ trang gian hàng. Địa chỉ chỉ mở một sản phẩm riêng lẻ có thể không phù hợp với dịch vụ theo dõi shop.'],
    ['Kiểm tra trước khi gửi', 'Đối chiếu tên shop, ảnh đại diện và số người theo dõi ban đầu. Lượt theo dõi là chỉ số của gian hàng, không thể dùng để suy ra lượng đơn bán hoặc doanh thu.'],
  ],
};

export const pages: Page[] = [
  ...platforms.map(p => ({
    path: '/' + p.name.toLowerCase(), title: p.title, description: p.description,
    sections: guidance[p.name], service: p.name,
  })),
  {path:'/bang-gia', title:'Cách tính giá dịch vụ', description:'Cách đọc đơn giá, kiểm tra giới hạn và đối chiếu tổng tiền trước khi đặt dịch vụ trên Hacklike43.', sections:[
    ['Xem đơn giá hiện hành', 'Đăng nhập, mở Bảng giá & Cấp bậc rồi tìm nền tảng và mã dịch vụ. Đơn giá có thể khác nhau theo mã. Giá đang hiển thị trong tài khoản là điểm bắt đầu để so sánh.'],
    ['Ví dụ tính tổng tiền', 'Giả sử một lượt có giá 20 đồng. Với 500 lượt cho một bài, tổng giá là 10.000 đồng. Nếu đặt cho hai bài cùng số lượng, tổng là 20.000 đồng. Đây là ví dụ tính toán, không phải báo giá hiện hành.'],
    ['Khi chọn nhiều loại', 'Lấy số lượt phân bổ cho từng loại nhân với đơn giá tương ứng rồi cộng các khoản. Kiểm tra số lượng tối thiểu, tối đa và ô Tổng giá trước khi nhấn Mua.'],
  ]},
  {path:'/huong-dan', title:'Hướng dẫn đặt và theo dõi đơn', description:'Từ bước chọn liên kết, nhập số lượng và hẹn giờ đến cách tìm mã đơn khi cần hỗ trợ trên Hacklike43.', sections:[
    ['1. Chuẩn bị liên kết', 'Chọn đúng nền tảng, mở bài viết hoặc hồ sơ cần dùng rồi sao chép liên kết. Khi mua nhiều bài, nhập mỗi đường dẫn trên một dòng và bỏ các dòng trùng.'],
    ['2. Xác nhận chi phí', 'Đọc mô tả mã dịch vụ, nhập số lượng và kiểm tra Tổng giá cùng số dư khả dụng. Nếu dùng chế độ hẹn giờ, kiểm tra lại ngày và giờ Việt Nam.'],
    ['3. Tìm lại kết quả', 'Mở Danh sách đơn hoặc Lịch chạy đơn. Nếu mạng bị ngắt trong lúc xác nhận, kiểm tra lịch sử và lần mua đang chờ trước khi gửi lại để tránh đặt trùng.'],
  ]},
  {path:'/gioi-thieu', title:'Giới thiệu Hacklike43', description:'Tìm hiểu cách Hacklike43 tập hợp danh mục dịch vụ, quản lý chi phí và theo dõi trạng thái đơn trong cùng tài khoản.', sections:[
    ['Một tài khoản cho nhiều nền tảng', 'Hacklike43 tập hợp các mã dịch vụ theo nền tảng và loại tương tác. Người dùng có thể đối chiếu đơn giá, lên lịch và xem lại lịch sử xử lý trong tài khoản.'],
    ['Phạm vi dịch vụ', 'Hacklike43 hoạt động độc lập với các nền tảng được liệt kê. Chỉ số tương tác không bảo đảm doanh thu hay thứ hạng. Hãy kiểm tra quy định của nền tảng và điều kiện của từng mã trước khi dùng.'],
  ]},
  {path:'/lien-he', title:'Liên hệ hỗ trợ Hacklike43', description:'Tìm kênh hỗ trợ trong tài khoản và chuẩn bị thông tin khi cần kiểm tra giao dịch, đơn hàng hoặc lịch chạy.', sections:[
    ['Gửi yêu cầu ở đâu?', 'Đăng nhập và chọn Liên hệ hỗ trợ trong thanh menu để xem các kênh đang được cung cấp. Với câu hỏi về một đơn, hãy lấy mã từ Danh sách đơn trước khi liên hệ.'],
    ['Thông tin cần gửi', 'Ghi rõ thời điểm, mã giao dịch hoặc mã đơn và trạng thái bạn thấy. Che thông tin riêng tư trong ảnh chụp. Không gửi mật khẩu hay mã xác thực.'],
  ]},
];

export function PublicPage({page}: {page:Page}) {
  return <div className="public-guide">
    <header><a href="/"><BrandLogo/></a><a href="/login">Đăng nhập</a></header>
    <main>
      <nav aria-label="Đường dẫn"><a href="/">Trang chủ</a> / {page.title}</nav>
      <h1>{page.title}</h1>
      <p className="guide-lead">{page.description}</p>
      {page.sections.map(([heading,text]) => <section key={heading}><h2>{heading}</h2><p>{text}</p></section>)}
      <a className="guide-action" href={page.path==='/lien-he'?'/support':page.path==='/bang-gia'?'/pricing':'/login'}>
        {page.path==='/lien-he'?'Mở trang hỗ trợ':page.path==='/bang-gia'?'Xem giá trong tài khoản':'Đăng nhập Hacklike43'}
      </a>
      <footer><h2>Khám phá thêm</h2>
        {pages.filter(p=>p!==page).map(p=><a key={p.path} href={p.path}>{p.service || p.title}</a>)}
        <a href="/blog">Blog</a>
      </footer>
    </main>
  </div>;
}
