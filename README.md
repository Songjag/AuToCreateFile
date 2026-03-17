# Auto CreateFile

Extension VS Code tự động tạo file theo tên thư mục mới tạo.

# Điều kiện kích hoạt có file *.learner

![Mẫu file .learner](media/namefile.png)

## Chức năng

Khi bạn tạo một thư mục mới (kể cả thư mục con), extension sẽ:

- Tạo file `folderName.<ext>` theo ngôn ngữ đã chọn trong setting.
- Tạo file `folderName.md` (nếu bật tùy chọn markdown).

Ví dụ:

- Tạo thư mục `SelectionSort` và đặt `autoCreateFile.language = python`.
- Kết quả: tạo `SelectionSort.py` và `SelectionSort.md` trong thư mục đó.

## Cài đặt

Trong VS Code Settings, tìm `Auto CreateFile`:

- `autoCreateFile.language`: Chọn ngôn ngữ (`python`, `cpp`, `c`, `java`, `javascript`, `go`, `rust`).
- `autoCreateFile.createMarkdown`: Bật/tắt tạo file markdown.
- `autoCreateFile.overwriteExisting`: Cho phép ghi đè file đã tồn tại.

## Phát triển extension

```bash
npm install --no-bin-links
npm run compile
```

Nếu project đặt trên ổ exFAT/NTFS (thường trong `/run/media/...`), `--no-bin-links` giúp tránh lỗi symlink của npm.

Nhấn `F5` trong VS Code để mở cửa sổ Extension Development Host và thử tạo thư mục mới.
