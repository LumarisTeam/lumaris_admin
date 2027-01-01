import request from "../request";
import type { ApiResponse, PaginatedData } from "../../types/api";
import type { School, SchoolAssistant, Feature, ServiceTokenStatus } from "../../types/school";

export interface CreateSchoolData {
  assistant?: SchoolAssistant;
  code: string;
  name: string;
  website: string;
  /** 可为空串；留空则客户端回退到 website。 */
  edu_system_url: string;
  features: Feature[];
  week_start_day: number;
}

export interface UpdateSchoolData {
  assistant?: SchoolAssistant | null;
  name?: string;
  website?: string;
  edu_system_url?: string;
  features?: Feature[];
  enabled?: boolean;
  week_start_day?: number;
}

/** 列出所有学校（含未启用），支持分页 */
export async function getAdminSchools(
  page = 1,
  pageSize = 50,
): Promise<PaginatedData<School>> {
  const res = await request.get<ApiResponse<PaginatedData<School>>>(
    "/api/v1/admin/schools",
    { params: { page, page_size: pageSize } },
  );
  return res.data.data;
}

/** 新增学校 */
export async function createSchool(data: CreateSchoolData): Promise<School> {
  const res = await request.post<ApiResponse<School>>("/api/v1/admin/schools", data);
  return res.data.data;
}

/** 更新学校（部分更新） */
export async function updateSchool(code: string, data: UpdateSchoolData): Promise<School> {
  const res = await request.put<ApiResponse<School>>(
    `/api/v1/admin/schools/${encodeURIComponent(code)}`,
    data,
  );
  return res.data.data;
}

/** 删除学校 */
export async function deleteSchool(code: string): Promise<void> {
  await request.delete<ApiResponse<null>>(`/api/v1/admin/schools/${encodeURIComponent(code)}`);
}

const serviceTokenUrl = (code: string) =>
  `/api/v1/admin/schools/${encodeURIComponent(code)}/service-token`;

/** 查询服务凭据状态，未设置时返回 null */
export async function getServiceTokenStatus(code: string): Promise<ServiceTokenStatus | null> {
  const res = await request.get<ApiResponse<ServiceTokenStatus | null>>(serviceTokenUrl(code), {
    validateStatus: (status) => status === 200 || status === 404,
  });
  if (res.status === 200) return res.data.data;
  // 学校不存在、后端版本过旧同样是 404，不能当成「未设置」。
  if (res.data.message === "service token not configured") return null;
  throw new Error(res.data.message || "请求失败 (404)");
}

/** 设置或更换服务凭据 */
export async function setServiceToken(code: string, token: string): Promise<ServiceTokenStatus> {
  const res = await request.put<ApiResponse<ServiceTokenStatus>>(serviceTokenUrl(code), { token });
  return res.data.data;
}

/** 删除服务凭据 */
export async function deleteServiceToken(code: string): Promise<void> {
  await request.delete<ApiResponse<null>>(serviceTokenUrl(code));
}
