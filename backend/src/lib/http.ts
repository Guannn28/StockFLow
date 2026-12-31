export class ApiError extends Error {
  status: number;
  details: Record<string, unknown>;

  constructor(status: number, message: string, details: Record<string, unknown> = {}) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export function integer(value: unknown, name: string, min = 1): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > 2147483647) {
    throw new ApiError(400, `${name} harus bilangan bulat dari ${min} sampai 2147483647.`);
  }
  return value;
}

export function id(value: unknown) {
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) throw new ApiError(400, 'ID tidak valid.');
  return integer(Number(value), 'ID');
}

export function text(value: unknown, name: string, max: number) {
  if (typeof value !== 'string' || !value.trim() || value.length > max || value.includes('\0')) {
    throw new ApiError(400, `${name} wajib diisi, maksimal ${max} karakter.`);
  }
  return value.trim();
}

export function pageNumber(value: unknown) {
  return value === undefined ? 1 : id(value);
}

export function dateFilter(value: unknown) {
  if (value === undefined) return null;
  if (typeof value !== 'string' || !/^[1-9]\d{3}-\d\d-\d\d$/.test(value)
      || !Number.isFinite(Date.parse(value)) || new Date(value).toISOString().slice(0, 10) !== value) {
    throw new ApiError(400, 'Gunakan tanggal yang valid dalam format YYYY-MM-DD.');
  }
  return value;
}

export function pageOf<T>(rows: T[], page: number) {
  return { items: rows.slice(0, 25), page, pageSize: 25, hasNext: rows.length > 25 };
}
