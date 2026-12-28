const zh = {
  tooManyRequests: "操作太频繁，请稍后再试",
  signInRequired: "请先登录",
  adminOnly: "仅管理员可操作",
  profileRequired: "请先完善资料",
  registrationClosed: "注册已关闭",
  wrongInviteCode: "邀请码错误",
  emailTaken: "该邮箱已注册",
  wrongCredentials: "邮箱或密码错误",
  invalidBirthday: "请选择有效的生日",
  nicknameTaken: "昵称已被使用",
  noRecord: "该日期没有记录",
  futureDate: "不能记录未来的日期",
  lockedDate: "只能记录或修改最近 3 天的数据",
  invalidToken: "访问令牌无效",

  // MCP
  serverTitle: "轻屿",
  getWeights:
    "查询我的体重记录（kg）、身高（cm）和当前 BMI。BMI 按中国标准：<18.5 偏瘦，18.5–23.9 正常，24–27.9 超重，≥28 肥胖。bmr 是基础代谢，dailyEnergy 是按活动量 activity 估算的每日总消耗（kcal，Mifflin-St Jeor 公式）；intake 是结合 BMI 给出的每日摄入建议范围 min–max（kcal），plan 为 lose 减重、trim 小幅减重、keep 保持、build 小幅增重、gain 温和增重；weeklyLoss 是减重时理论上每周可减的 kg。缺少身高、未满 18 岁或未选活动量时为 null。",
  daysParam: "返回最近多少天的记录",
  saveWeight:
    "记录我的体重，当天已有记录时覆盖。只能写今天、昨天和前天，更早的记录已锁定，也不能写未来日期。",
  weightParam: "体重，单位 kg",
  dateParam: "YYYY-MM-DD，省略表示今天",
  getPlaza:
    "查看广场上所有成员的昵称、当前体重（kg）、BMI、近 30 天变化 monthChange、累计变化 totalChange（kg，负数为减重）和累计比例 totalPercent（%）。isMe 表示我自己。",
};

const en: typeof zh = {
  tooManyRequests: "Too many attempts, please try again later",
  signInRequired: "Please sign in",
  adminOnly: "Only the admin can do this",
  profileRequired: "Please complete your profile first",
  registrationClosed: "Registration is closed",
  wrongInviteCode: "Wrong invite code",
  emailTaken: "This email is already registered",
  wrongCredentials: "Wrong email or password",
  invalidBirthday: "Please choose a valid birthday",
  nicknameTaken: "This nickname is taken",
  noRecord: "There is no record on this date",
  futureDate: "Future dates can't be recorded",
  lockedDate: "Only the last 3 days can be recorded or changed",
  invalidToken: "Invalid access token",

  serverTitle: "Qingyu",
  getWeights:
    "Get my weight records (kg), height (cm) and current BMI. BMI follows the Chinese standard: <18.5 underweight, 18.5–23.9 normal, 24–27.9 overweight, ≥28 obese. bmr is the basal metabolic rate and dailyEnergy the daily total for the activity level (kcal, estimated by Mifflin-St Jeor); intake is the advised daily intake range min–max (kcal) according to BMI, with plan lose, trim (slight loss), keep, build (slight gain) or gain; weeklyLoss is the kg a week that would take off in theory when losing. These are null without a height, under 18, or with no activity level chosen.",
  daysParam: "How many recent days of records to return",
  saveWeight:
    "Record my weight, replacing the record of that day if there is one. Only today and the two days before can be written; older records are locked and future dates are rejected.",
  weightParam: "Weight in kg",
  dateParam: "YYYY-MM-DD, today if omitted",
  getPlaza:
    "See every member on the community page: nickname, current weight (kg), BMI, 30-day change monthChange, overall change totalChange (kg, negative means lost) and overall percentage totalPercent (%). isMe marks myself.",
};

const messages = { zh, en };

export type Language = keyof typeof messages;
export type MessageKey = keyof typeof zh;

// Without a stated preference, such as Node's default "*", answers are Chinese
export function languageOf(header?: string | null): Language {
  const preferred = header?.trim().toLowerCase();
  return !preferred || preferred.startsWith("zh") || preferred.startsWith("*")
    ? "zh"
    : "en";
}

export const textIn = (language: Language) => messages[language];

export const message = (
  request: { headers: { "accept-language"?: string } },
  key: MessageKey,
) => textIn(languageOf(request.headers["accept-language"]))[key];
