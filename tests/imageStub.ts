/** Node không có Image: file nào nạp ảnh ngay lúc import thì test phải import file này trước */
(globalThis as any).Image ??= class { src = ""; };
