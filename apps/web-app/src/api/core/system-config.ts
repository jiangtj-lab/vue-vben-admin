import type { JsonSchema } from '#/types/openapi';

import { baseRequestClient, requestClient } from '#/api/request';

export namespace SystemConfigApi {
  /** 前端渲染类型 */
  export type ItemType =
    | 'JSON'
    | 'MULTI_SELECT'
    | 'SELECT'
    | 'SWITCH'
    | 'TEXT'
    | 'TEXTAREA';

  /** 可选值，first 为值、second 为显示文本 */
  export interface ProviderEntry {
    first: string;
    second: string;
  }

  /** 候选项来源：LOCAL 随配置项返回，SERVER 打开编辑框时按需请求 */
  export type OptionsSource = 'LOCAL' | 'SERVER';

  /** 配置项分组 */
  export interface Group {
    name: string;
    /** 分组排序号（升序） */
    order: number;
  }

  /** 系统配置项信息 */
  export interface ItemInfo {
    description: string;
    /** 格式化后的展示值（历史拼写） */
    formatedValue?: null | string;
    group: Group;
    /** 是否存在持久化的覆盖值 */
    isModified: boolean;
    key: string;
    name: string;
    /** 修改后是否需要刷新配置缓存 */
    needRefresh: boolean;
    /** 同组内排序号（升序） */
    order: number;
    /** 可选值列表；SERVER 来源时为静态兜底值，实际候选项按需请求 */
    provider: ProviderEntry[];
    /** 服务端选项提供者标识，仅 SERVER 有意义，前端无需解析 */
    providerKey?: null | string;
    /** 候选项来源，缺失时按 LOCAL 处理 */
    providerSource?: OptionsSource;
    /** 候选项获取地址，为空时使用默认端点 */
    providerUrl?: null | string;
    /** JSON 类型配置项的结构描述 */
    schema?: JsonSchema;
    /** 是否为敏感项（整体脱敏） */
    secret: boolean;
    /** JSON 类型下需要局部脱敏的字段路径 */
    secretPaths: string[];
    /** 分类标签 */
    tag: string[];
    type: ItemType;
    /** 当前值；secret 项在此处已脱敏 */
    value: string;
  }

  export interface ListParams {
    /** 按 tag 过滤，为空则返回全部 */
    tag?: string;
  }

  /** 公开配置项（仅含 key / name / value） */
  export interface PublicItemInfo {
    key: string;
    name: string;
    value: string;
  }
}

/**
 * 查询公开配置项（无需登录与权限）
 * 使用 baseRequestClient，避免携带 Authorization 头与全局错误提示
 */
export async function getPublicSystemConfigsApi() {
  // baseRequestClient 未注册响应拦截器，直接返回 AxiosResponse
  const { data } = await baseRequestClient.instance.get<
    SystemConfigApi.PublicItemInfo[]
  >('/system/configs/public');
  return data;
}

/**
 * 查询系统配置项列表（需要 admin 角色）
 */
export async function listSystemConfigsApi(
  params?: SystemConfigApi.ListParams,
) {
  return requestClient.get<SystemConfigApi.ItemInfo[]>('/system/configs', {
    params,
  });
}

/**
 * 查询单个配置项
 */
export async function getSystemConfigApi(key: string) {
  return requestClient.get<SystemConfigApi.ItemInfo>(
    `/system/configs/${encodeURIComponent(key)}`,
  );
}

/**
 * 查询配置项候选项（providerSource 为 SERVER 时，在打开编辑框时调用）
 * 请求地址优先取配置项的 providerUrl，为空时使用默认端点
 */
export async function getSystemConfigOptionsApi(
  key: string,
  providerUrl?: null | string,
): Promise<SystemConfigApi.ProviderEntry[]> {
  const url =
    providerUrl || `/system/configs/${encodeURIComponent(key)}/options`;
  return requestClient.get<SystemConfigApi.ProviderEntry[]>(url);
}

/**
 * 写入配置项覆盖值
 */
export async function updateSystemConfigApi(key: string, value: string) {
  return requestClient.put<SystemConfigApi.ItemInfo>(
    `/system/configs/${encodeURIComponent(key)}`,
    { value },
  );
}

/**
 * 删除配置项覆盖值（恢复默认）
 */
export async function resetSystemConfigApi(key: string) {
  return requestClient.delete<SystemConfigApi.ItemInfo>(
    `/system/configs/${encodeURIComponent(key)}`,
  );
}

/**
 * 刷新系统配置缓存
 */
export async function refreshSystemConfigApi() {
  return requestClient.post<null>('/system/configs/refresh');
}

/**
 * 生成可粘贴到 application.properties 的配置行（text/plain）
 */
export async function getSystemConfigPropertiesApi(key: string) {
  return requestClient.get<string>(
    `/system/configs/${encodeURIComponent(key)}/properties`,
    { responseType: 'text' },
  );
}
