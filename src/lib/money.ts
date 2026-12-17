/**
 * 金额写法守卫：原型只展示价值等级 高 / 中 / 低，卡片与弹框任何位置都不得出现金额。
 * 覆盖：货币符号（¥ ￥ $ ＄）；数字 + 元 / 万 / 亿（含小数、千分位、可选空格，如 300 元、5000 万、1.2 亿）；
 * 中文数字 + 万 / 亿（如 五千万元、贰仟万元）。
 * 注意：不单独匹配「元」字——虚构企业名「启元新材」与「启元」本身含「元」，裸匹配会把企业名误报为金额；
 * 金额里的「元」按写法总是跟在一个数字后面（300 元 / 300元）。
 */
export const MONEY_PATTERN = /[¥￥$＄]|\d[\d,，]*(?:\.\d+)?\s*(?:元|万|亿)|[零一二两三四五六七八九十百千万亿仟佰拾]+(?:万|亿)/u;

export function containsMoney(text: string): boolean {
  return MONEY_PATTERN.test(text);
}

/** 返回文本里命中的全部金额写法片段，便于机器行与失败信息直接打印。 */
export function findMoney(text: string): string[] {
  return text.match(new RegExp(MONEY_PATTERN.source, 'gu')) ?? [];
}
