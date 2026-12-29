/** 화면에서 API를 부르는 얇은 함수. 실패하면 서버가 준 한국어 문구로 Error를 던진다 */
export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export async function api<T = { ok: true }>(path: string, method = "GET", body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("인터넷 연결을 확인해주세요.", 0);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(data?.error ?? "잠시 후 다시 시도해주세요.", res.status);
  return data as T;
}
