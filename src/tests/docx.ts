import {translateDocxWithMap} from "../helpers/docx.ts";
import * as fs from "node:fs";

const texts = {
    "0": {
        "originalText": "This is a sample document.",
        "translatedText": "Đây là một tài liệu mẫu."
    },
    "1": {
        "originalText": "Hello world!",
        "translatedText": "Xin chào thế giới!"
    },
    "2": {
        "originalText": "Company ABC",
        "translatedText": "Công ty XYZ"
    },
    "3": {
        "originalText": "Thank you!",
        "translatedText": "Cảm ơn bạn!"
    },
    "4": {
        "originalText": "Current year is 2024",
        "translatedText": "Năm hiện tại là 2025"
    },
    "5": {
        "originalText": "Confidential — 2024",
        "translatedText": "Bí mật — 2025"
    },
    "6": {
        "originalText": "Dear {{NAME}}, your order #12345 is confirmed.",
        "translatedText": "Kính gửi {{TÊN}}, đơn hàng #12345 của bạn đã được xác nhận."
    },
    "7": {
        "originalText": "Open the app",
        "translatedText": "Mở ứng dụng"
    },
    "8": {
        "originalText": "Sign in",
        "translatedText": "Đăng nhập"
    },
    "9": {
        "originalText": "Start the trial",
        "translatedText": "Bắt đầu dùng thử"
    },
    "10": {
        "originalText": "Page footer — Thank you!",
        "translatedText": "Chân trang — Cảm ơn bạn!"
    }
}

const bootstrap = async (filename: string) => {
    const docxBuffer = fs.readFileSync(filename);
    const translatedBuffer = await translateDocxWithMap(docxBuffer, texts);
    fs.writeFileSync(`./translated-${filename}`, translatedBuffer);
}
void bootstrap('example_complex.docx');