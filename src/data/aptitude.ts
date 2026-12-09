// Cấu hình tư chất. Chỉnh tỉ lệ ở đây, không cần sửa code logic.
// Nguyên tác (Saga of Gu — Aptitude): tư chất = % chân nguyên trong không khiếu (Đinh 2–3 thành,
// Bính 4–5, Ất 6–7, Giáp 8–9). Bính tu chậm ~2 lần Ất, ~4 lần Giáp → tốc độ hồi ∝ %² (progression.ts).
// Dưới 10 bước trong biển hoa nguyệt lan = không có tư chất; trên Giáp là Thập Tuyệt Thể (chưa làm).
export type Grade = "giap" | "at" | "binh" | "dinh";

export interface GradeDef {
  id: Grade;
  name: string;
  weight: number;                 // tỉ lệ xuất hiện (%), tổng = 100
  percentRange: [number, number]; // % chân nguyên trong không khiếu
  color: string;
  outlook: string;                // triển vọng cảnh giới theo nguyên tác (chỉ hiển thị)
}

export const GRADES: GradeDef[] = [
  { id: "giap", name: "Giáp", weight: 1,  percentRange: [80, 99], color: "#8c7236",
    outlook: "Nguyên tác: Giáp đẳng có thể tu tới ngũ chuyển." },
  { id: "at",   name: "Ất",   weight: 9,  percentRange: [60, 79], color: "#7b4fa8",
    outlook: "Nguyên tác: Ất đẳng thường dừng ở tam – tứ chuyển." },
  { id: "binh", name: "Bính", weight: 30, percentRange: [40, 59], color: "#2f5f9a",
    outlook: "Nguyên tác: Bính đẳng thường dừng ở nhị chuyển, hiếm khi chạm tam chuyển." },
  { id: "dinh", name: "Đinh", weight: 60, percentRange: [20, 39], color: "#6b665d",
    outlook: "Nguyên tác: Đinh đẳng thường chỉ tới nhất – nhị chuyển." },
];

export const GRADE_BY_ID: Record<Grade, GradeDef> = Object.fromEntries(
  GRADES.map((g) => [g.id, g])
) as Record<Grade, GradeDef>;

/** Lễ khai khiếu: số bước trong biển hoa ≈ % / 2 (Saga of Gu: Đinh 10–20, Bính 20–30, Ất 30–40, Giáp 40–50) */
export const stepsFromPercent = (percent: number) => Math.floor(percent / 2);
