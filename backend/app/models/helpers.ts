/**
 * Hàm prepare/consume dùng cho cột jsonb và decimal.
 * - Mảng JS phải stringify trước khi ghi, nếu không driver pg sẽ hiểu là kiểu ARRAY.
 * - Cột decimal được pg trả về dạng chuỗi -> chuyển sang number.
 */
export const jsonColumn = {
  prepare: (value: unknown) =>
    value === null || value === undefined ? value : JSON.stringify(value),
  consume: (value: unknown) => (typeof value === 'string' ? JSON.parse(value) : value),
}

export const decimalColumn = {
  consume: (value: unknown) => (value === null || value === undefined ? null : Number(value)),
}
