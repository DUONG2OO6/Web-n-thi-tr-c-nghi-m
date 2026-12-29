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

## Deploy lên Railway (khuyến nghị dùng Railway Website)
Đây là frontend tĩnh, không cần backend hay máy chủ chạy liên tục. Railway Website phù hợp hơn việc chạy `vite preview` như một server:
1. Đăng nhập Railway, chọn **New → Website** (hoặc vào `railway.com/new` và chọn Website).
2. Kết nối GitHub và chọn repository vừa push.
3. Đặt Build Command là `npm run build` nếu Railway không tự nhận diện.
4. Đặt Output Directory là `dist` nếu Railway yêu cầu.
5. Để Website Type là **Static site**. Railway tự cấp domain HTTPS sau khi deploy.

Có thể deploy trực tiếp bằng Railway CLI:
```bash
npm install
railway login
railway up --website
```

## Tính năng
- Luyện theo ngân hàng 300 câu, lọc chủ đề và tìm kiếm nội dung.
- Tạo lượt luyện ngẫu nhiên theo số lượng câu tùy chọn.
- Thi thử 10 mã đề, đồng hồ 45 phút, phiếu điều hướng câu hỏi.
- Chấm điểm, hiển thị đáp án đúng và giải thích cho ngân hàng.
- Lưu câu sai từ chế độ ngân hàng để luyện lại.
- Lưu số liệu tổng quan trên trình duyệt bằng localStorage.
- Responsive cho máy tính và điện thoại.

## Lưu ý dữ liệu
- Đáp án ngân hàng lấy từ bảng đáp án trong file đáp án; giải thích gắn theo số câu.
- Đáp án 10 mã đề lấy từ phần đáp án mã đề 101–110.
- File đáp án không cung cấp giải thích riêng cho từng câu của 10 mã đề nên ứng dụng không tự tạo phần giải thích.
- Tiến độ lưu trên trình duyệt hiện tại, không tự đồng bộ giữa các thiết bị hoặc người dùng.
- Ứng dụng hiện không có tài khoản đăng nhập hoặc cơ sở dữ liệu máy chủ.

## Tài liệu triển khai
- Railway Websites: https://docs.railway.com/websites
- Vite Static Deployment: https://vite.dev/guide/static-deploy.html
