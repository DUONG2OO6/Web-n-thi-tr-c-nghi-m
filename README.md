# STUDYFLOW — Web luyện trắc nghiệm Chương 5

Ứng dụng React + Vite, giao diện responsive, chạy client-side. Dữ liệu được trích từ 3 tài liệu DOCX người dùng cung cấp:
- 300 câu ngân hàng + đáp án và giải thích.
- 10 mã đề (101–110), mỗi đề 40 câu + đáp án.

## Chạy trên máy bằng VS Code
1. Cài Node.js 22.12 trở lên.
2. Giải nén ZIP và mở thư mục `quiz-chuong-5` trong VS Code.
3. Mở Terminal tại thư mục dự án:
   ```bash
   npm install
   npm run dev
   ```
4. Mở địa chỉ localhost được hiển thị trong Terminal (thường là `http://localhost:5173`).

## Đưa lên GitHub
Tạo repository mới trên GitHub, sau đó chạy tại Terminal trong thư mục dự án:
```bash
git init
git add .
git commit -m "Initial quiz app"
git branch -M main
git remote add origin https://github.com/TEN-TAI-KHOAN/TEN-REPO.git
git push -u origin main
```
Thay URL bằng repository của bạn.

## Deploy và chạy liên tục trên Railway
Ứng dụng vẫn chạy phần giao diện và lưu tiến độ trên trình duyệt, nhưng dùng một Node.js production server để Railway có thể quản lý tiến trình, cấp cổng qua biến `PORT` và kiểm tra sức khỏe tại `/health`.

1. Push mã nguồn lên GitHub và tạo service mới trên Railway từ repository đó.
2. Dùng Node.js 22.12 trở lên. Đặt Build Command là `npm run build` và Start Command là `npm start` nếu Railway không tự nhận diện các script trong `package.json`.
3. Trong phần cài đặt service, đặt Healthcheck Path là `/health` và Restart Policy là `Always`.
4. Tạo domain công khai trong phần Networking nếu cần truy cập từ Internet.

### Bật mật khẩu truy cập
Trong **Railway → service → Variables**, thêm biến `SITE_PASSWORD` với mật khẩu bạn muốn dùng (không ghi mật khẩu vào mã nguồn). Service sẽ không khởi động nếu chưa cấu hình biến này. Toàn bộ ứng dụng và file tĩnh sẽ yêu cầu mật khẩu; `/health` vẫn mở cho Railway health check. Phiên đăng nhập hết hạn sau 12 giờ và cần đăng nhập lại sau khi service khởi động lại.

Railway khởi động lại service khi tiến trình lỗi theo chính sách restart của service. Tính khả dụng liên tục còn phụ thuộc trạng thái service, giới hạn và gói dịch vụ Railway; đây không phải cam kết uptime tuyệt đối. Dữ liệu học tập tiếp tục nằm trong `localStorage` của từng trình duyệt, không được đồng bộ giữa thiết bị.

Có thể deploy bằng Railway CLI sau khi liên kết project và service:
```bash
npm install
railway login
railway link
railway up
```

## Tính năng
- Luyện theo ngân hàng 300 câu, lọc chủ đề và tìm kiếm nội dung.
- Tạo lượt luyện ngẫu nhiên theo số lượng câu tùy chọn.
- Thi thử 10 mã đề, đồng hồ 45 phút, phiếu điều hướng câu hỏi.
- Chấm điểm, hiển thị đáp án đúng và giải thích cho ngân hàng.
- Lưu câu sai từ chế độ ngân hàng để luyện lại.
- Đặt tên hiển thị, xem bảng xếp hạng theo điểm thành tích và lịch sử 100 lượt làm gần nhất.
- Xem điểm cao nhất, số bài thi thử và tổng câu đúng theo dữ liệu lưu trên trình duyệt.
- Chọn môn học, ôn theo từng chương hoặc tổng ôn toàn môn.
- Lưu số liệu tổng quan trên trình duyệt bằng localStorage.
- Responsive cho máy tính và điện thoại.
- Trên mobile có thanh điều hướng cuộn ngang, nút làm bài cố định ở đáy, bố cục câu hỏi/câu trả lời và bảng thành tích được tối ưu theo màn hình nhỏ.

## Lưu ý dữ liệu
- Đáp án ngân hàng lấy từ bảng đáp án trong file đáp án; giải thích gắn theo số câu.
- Đáp án 10 mã đề lấy từ phần đáp án mã đề 101–110.
- File đáp án không cung cấp giải thích riêng cho từng câu của 10 mã đề nên ứng dụng không tự tạo phần giải thích.
- Tiến độ lưu trên trình duyệt hiện tại, không tự đồng bộ giữa các thiết bị hoặc người dùng.
- Ứng dụng hiện không có tài khoản đăng nhập hoặc cơ sở dữ liệu máy chủ.

## Cấu trúc dữ liệu theo môn và chương
Khi bổ sung tài liệu câu hỏi, thêm trường `subject` và `chapter` vào từng câu trong `src/questions.json`. Thêm danh sách môn vào khóa `subjects` ở cấp cao nhất:

```json
{
  "subjects": [
    {
      "id": "htttql",
      "name": "Hệ thống thông tin quản lý",
      "short": "HTTTQL",
      "description": "Mô tả môn học",
      "chapters": [
        {"id": "chuong-1", "name": "Chương 1"}
      ]
    }
  ],
  "bank": [],
  "exams": {}
}
```

Mỗi câu trong `bank` nên có `subject` trùng `id` môn và `chapter` trùng `id` chương. Dùng `chapter: "all"` hoặc bỏ `chapter` khi câu thuộc tổng ôn nhiều chương.

## Tài liệu triển khai
- Railway Websites: https://docs.railway.com/websites
- Vite Static Deployment: https://vite.dev/guide/static-deploy.html
