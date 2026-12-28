/**
 * Gratitude Lens — 근거 기반 렌즈 문장 은행 (TypeScript 변환)
 *
 * 원본: gratitude-lens/api/_lib/lens-bank.js (읽기 전용 참조)
 *
 * - 렌즈 문장(lens statement)은 LLM이 생성하지 않는다.
 *   LLM은 lensId를 순위대로 고르기만 하고, 서버가 이 은행에서 문장을 선택한다.
 * - 변형 문장의 {person:와}, {place:은} 슬롯은 일기에 실제로 적힌 이름으로만 채운다.
 * - 모든 문장은 사용자가 확인·수정하는 잠정적 제안이다.
 */

// ─── Source Citations ─────────────────────────────────────────────────────────

export interface LensSource {
  citation: string;
  url: string;
}

export const SOURCES: Record<string, LensSource> = {
  kssas: {
    citation: "박홍석·이정미 (2018). 한국판 상황적 자기인식척도(K-SSAS)의 타당화 연구",
    url: "https://doi.org/10.16983/kjsp.2018.15.2.177",
  },
  sris: {
    citation: "Grant, Franklin & Langford (2002). The Self-Reflection and Insight Scale. Social Behavior and Personality",
    url: "https://doi.org/10.2224/sbp.2002.30.8.821",
  },
  selfDistancing: {
    citation: "Kross, Ayduk & Mischel (2005). When asking \"why\" does not hurt. Psychological Science",
    url: "https://doi.org/10.1111/j.1467-9280.2005.01600.x",
  },
  findRemindBind: {
    citation: "Algoe (2012). Find, remind, and bind: The functions of gratitude in everyday relationships. Social and Personality Psychology Compass",
    url: "https://doi.org/10.1111/j.1751-9004.2012.00439.x",
  },
  benefitAppraisal: {
    citation: "Wood, Maltby, Stewart, Linley & Joseph (2008). A social-cognitive model of trait and state levels of gratitude. Emotion",
    url: "https://doi.org/10.1037/1528-3542.8.2.281",
  },
  sdt: {
    citation: "Ryan & Deci (2000). Self-determination theory and the facilitation of intrinsic motivation, social development, and well-being. American Psychologist",
    url: "https://doi.org/10.1037/0003-066X.55.1.68",
  },
  savoring: {
    citation: "Bryant & Veroff (2007). Savoring: A new model of positive experience. Lawrence Erlbaum",
    url: "",
  },
  flow: {
    citation: "Csikszentmihalyi (1990). Flow: The psychology of optimal experience. Harper & Row",
    url: "",
  },
  restoration: {
    citation: "Kaplan (1995). The restorative benefits of nature: Toward an integrative framework. Journal of Environmental Psychology",
    url: "https://doi.org/10.1016/0272-4944(95)90001-2",
  },
  values: {
    citation: "Schwartz (1992). Universals in the content and structure of values. Advances in Experimental Social Psychology",
    url: "https://doi.org/10.1016/S0065-2601(08)60281-6",
  },
  selfCompassion: {
    citation: "Neff (2003). Self-compassion: An alternative conceptualization of a healthy attitude toward oneself. Self and Identity",
    url: "https://doi.org/10.1080/15298860309032",
  },
};

// ─── Framework Definitions ────────────────────────────────────────────────────

export interface LensFramework {
  label: string;
  source: string;
}

export const FRAMEWORKS: Record<string, LensFramework> = {
  "kssas.private":           { label: "K-SSAS 내면의 자기인식",                    source: "kssas" },
  "kssas.public":            { label: "K-SSAS 드러난 나의 모습",                    source: "kssas" },
  "kssas.environmental":     { label: "K-SSAS 환경적 자기인식",                     source: "kssas" },
  "sris.reflection":         { label: "SRIS 구체적 성찰",                           source: "sris" },
  "sris.insight":            { label: "SRIS 통찰로 연결하기",                        source: "sris" },
  "self-distancing.observer":{ label: "한 걸음 떨어져 보기",                         source: "selfDistancing" },
  "gratitude.find-remind-bind": { label: "감사의 관계 기능(찾기·떠올리기·잇기)",      source: "findRemindBind" },
  "gratitude.benefit-appraisal":{ label: "감사의 혜택 평가(마음·수고·가치)",          source: "benefitAppraisal" },
  "sdt.needs":               { label: "자기결정이론의 기본 욕구(자율·유능·관계)",      source: "sdt" },
  savoring:                  { label: "음미하기(Savoring)",                          source: "savoring" },
  flow:                      { label: "몰입(Flow)",                                 source: "flow" },
  restoration:               { label: "주의 회복 이론",                              source: "restoration" },
  "values.benevolence":      { label: "기본 가치 이론의 박애·돌봄",                   source: "values" },
  "self-compassion":         { label: "자기자비",                                    source: "selfCompassion" },
};

// ─── Angles ───────────────────────────────────────────────────────────────────

export interface LensAngle {
  label: string;
  guide: string;
  example: string;
  basis: string;
  frameworkIds: string[];
}

export const ANGLES: Record<string, LensAngle> = {
  contrast_facets: {
    label: "두 가지 이유 견주어 보기",
    guide: "한 장면 안에 서로 다른 종류의 이유(예: 머문 공간과 내가 해낸 과정)가 분명할 때, 둘 중 무엇이 더 고마웠는지 묻는다.",
    example: "조용한 공부방에서 집중한 것과 과제를 한 단계씩 풀어낸 것 중 무엇이 더 고마웠나요?",
    basis: "막연히 '좋았다'에서 멈추지 않고 고마웠던 이유를 구체적으로 구분해 보는 성찰 단계예요.",
    frameworkIds: ["sris.reflection"],
  },
  person_lens: {
    label: "그 사람과의 시간 들여다보기",
    guide: "일기에 등장한 사람과의 시간에서 무엇이 좋았는지, 그 사람이 나에게 어떤 존재라서 고마웠는지 묻는다.",
    example: "동기와 보낸 그 시간에서 무엇이 기분을 풀어줬을까요?",
    basis: "감사는 나에게 좋은 관계가 누구인지 알아차리고 그 관계를 다시 떠올리게 해요. 그 사람과의 시간에서 무엇이 좋았는지 살펴봐요.",
    frameworkIds: ["gratitude.find-remind-bind", "sdt.needs"],
  },
  place_lens: {
    label: "그 공간 들여다보기",
    guide: "일기 속 장소가 어떤 곳이라서 좋았는지(분위기, 익숙함, 새로움, 자연, 집중) 묻는다.",
    example: "동네 카페 창가 자리의 어떤 점이 좋았나요?",
    basis: "주변 환경이 내 마음에 준 영향을 알아차리는 '환경적 자기인식' 관점이에요.",
    frameworkIds: ["kssas.environmental", "restoration"],
  },
  inner_state: {
    label: "그때의 내 마음 알아차리기",
    guide: "그 순간 내 안에서 일어난 감정이나 몸의 느낌(안도, 설렘, 뿌듯함, 편안함 등)을 알아차리게 묻는다.",
    example: "발표 준비를 끝냈을 때, 마음에 가장 크게 남은 건 무엇이었나요?",
    basis: "그 순간 내 감정과 반응을 그대로 알아차리는 '내면의 자기인식' 관점이에요.",
    frameworkIds: ["kssas.private"],
  },
  enabling_condition: {
    label: "가능하게 한 것 찾기",
    guide: "그 좋은 순간을 가능하게 한 누군가의 마음·수고·도움이나 조건을 묻는다.",
    example: "엄마가 태워다 주신 일에서 무엇이 더 고마웠나요?",
    basis: "감사는 상대의 마음, 들인 수고, 실제로 도움이 된 정도를 어떻게 느끼는지에 따라 달라져요. 그중 무엇이 와닿았는지 살펴봐요.",
    frameworkIds: ["gratitude.benefit-appraisal"],
  },
  my_part: {
    label: "그 장면 속 나 바라보기",
    guide: "그 장면에서 내가 한 선택·행동·태도를 알아차리게 묻는다. 남이 나를 어떻게 봤는지는 추측하지 않는다.",
    example: "퇴근길에 공원에 들르기로 한 나는 무엇이 필요했던 걸까요?",
    basis: "그 장면에서 드러난 나의 선택과 태도를 알아차리는 관점이에요.",
    frameworkIds: ["kssas.public", "sdt.needs"],
  },
  future_seed: {
    label: "다음에도 남기고 싶은 것",
    guide: "다음에도 이런 순간을 만든다면 꼭 다시 있었으면 하는 요소를 묻는다.",
    example: "다음에 또 이런 저녁을 보낸다면 꼭 다시 있었으면 하는 건 무엇인가요?",
    basis: "좋았던 경험을 다음에도 알아볼 수 있는 조건으로 연결하는 '통찰' 단계예요.",
    frameworkIds: ["sris.insight", "savoring"],
  },
  step_back: {
    label: "한 걸음 떨어져 보기",
    guide: "힘든 일이 섞인 일기에서, 한 걸음 떨어져 그 하루를 버티게 해준 작은 것을 묻는다. 힘든 일을 다시 파고들지 않는다.",
    example: "정신없던 하루 중에 잠깐이라도 숨 돌리게 해준 건 무엇이었나요?",
    basis: "힘든 장면에 다시 빠져들기보다 한 걸음 떨어져서, 무엇이 힘이 되었는지 바라보는 방법이에요.",
    frameworkIds: ["self-distancing.observer"],
  },
};

export const ANGLE_IDS = Object.keys(ANGLES) as (keyof typeof ANGLES)[];

// ─── Lens Definitions ─────────────────────────────────────────────────────────

export type LensFamily =
  | "relationship"
  | "care"
  | "environment"
  | "activity"
  | "emotion"
  | "self"
  | "value";

export interface Lens {
  family: LensFamily;
  label: string;
  description: string;
  frameworkIds: string[];
  basis: string;
  /** Template strings — {person:와}, {place:은} slots filled from diary text */
  variants: string[];
}

export const LENSES: Record<string, Lens> = {
  // ── 관계 ──────────────────────────────────────────────────────────────────
  "relationship.open_conversation": {
    family: "relationship",
    label: "편안한 대화",
    description: "말과 생각을 부담 없이 주고받는 대화",
    frameworkIds: ["gratitude.find-remind-bind", "sdt.needs"],
    basis: "감사는 나에게 좋은 관계를 알아차리게 해요. 어떤 대화에서 힘을 얻는지 살펴보는 렌즈예요.",
    variants: [
      "편하게 이야기를 주고받을 수 있는 시간이 나에게 중요한 것 같아요.",
      "{person:와} 나눈 대화처럼, 부담 없이 생각을 꺼낼 수 있는 대화에서 힘을 얻는 편인가 봐요.",
      "말을 고르지 않아도 되는 대화 상대가 있다는 게 나를 편안하게 하는 것 같아요.",
    ],
  },
  "relationship.being_understood": {
    family: "relationship",
    label: "이해받는 느낌",
    description: "내 마음과 생각이 그대로 받아들여졌다는 느낌, 같은 고민을 나누는 공감",
    frameworkIds: ["gratitude.find-remind-bind", "sdt.needs"],
    basis: "관계 속에서 '연결되어 있다'는 느낌은 기본적인 심리적 욕구 중 하나예요.",
    variants: [
      "내 마음을 길게 설명하지 않아도 알아주는 사람이 있을 때 마음이 놓이는 것 같아요.",
      "{person:이} 내 이야기를 그대로 받아줄 때처럼, 이해받는다는 느낌이 나에게 큰 힘이 되는 것 같아요.",
      "같은 고민을 나눌 수 있는 사람이 곁에 있다는 게 나에게 중요한가 봐요.",
    ],
  },
  "relationship.mutual_attention": {
    family: "relationship",
    label: "서로 기울이는 관심",
    description: "서로의 말과 반응에 귀 기울이고 관심을 주고받는 순간",
    frameworkIds: ["gratitude.find-remind-bind"],
    basis: "감사는 서로에게 반응해 주는 관계를 알아보고 더 가까워지게 해요.",
    variants: [
      "서로의 말에 귀 기울이는 순간에 관계가 가까워진다고 느끼는 것 같아요.",
      "{person:와} 서로의 이야기에 집중하던 시간처럼, 주고받는 관심이 나를 채워주는 것 같아요.",
      "상대가 내 이야기에 반응해 줄 때 내가 소중하게 여겨진다고 느끼는 편인가 봐요.",
    ],
  },
  "relationship.shared_presence": {
    family: "relationship",
    label: "함께 있는 시간",
    description: "특별한 활동보다 함께 있다는 사실 자체, 같이 시간을 보내는 것",
    frameworkIds: ["sdt.needs", "gratitude.find-remind-bind"],
    basis: "관계 속에서 연결되어 있다는 느낌은 기본적인 심리적 욕구 중 하나예요.",
    variants: [
      "특별한 걸 하지 않아도, 좋아하는 사람과 함께 있다는 사실이 나에게 따뜻하게 남는 것 같아요.",
      "{person:와} 보낸 시간처럼, 같은 공간에 함께 있는 것만으로도 마음이 채워지는 편인가 봐요.",
      "바쁜 하루 중에 누군가와 시간을 나누는 순간이 나에게 소중한 것 같아요.",
    ],
  },
  "relationship.authenticity": {
    family: "relationship",
    label: "있는 그대로의 나",
    description: "관계 속에서 꾸미지 않고 나를 편안하게 드러내는 경험",
    frameworkIds: ["kssas.public", "sdt.needs"],
    basis: "관계 속에서 드러나는 나의 모습을 알아차리는 관점이에요.",
    variants: [
      "꾸미지 않은 모습 그대로 있어도 괜찮은 관계에서 내가 가장 편안해지는 것 같아요.",
      "{person:와} 있을 때처럼, 있는 그대로의 나를 보여줄 수 있는 사람이 나에게 소중한가 봐요.",
      "다른 사람 앞에서도 내 모습 그대로 있을 수 있을 때 마음이 가벼워지는 것 같아요.",
    ],
  },
  "relationship.shared_energy": {
    family: "relationship",
    label: "함께 나눈 웃음과 활기",
    description: "같이 웃고 들뜨고 반응하며 생기는 활기, 함께 노는 즐거움",
    frameworkIds: ["gratitude.find-remind-bind", "savoring"],
    basis: "좋은 감정을 함께 나누면 그 순간을 더 깊이 누리고 관계도 가까워져요.",
    variants: [
      "별일 아니어도 함께 크게 웃는 순간이 나에게 생기를 주는 것 같아요.",
      "{person:와} 함께 웃던 순간처럼, 같이 들뜨고 반응하는 시간이 나를 환하게 만드는 편인가 봐요.",
      "누군가와 즐거움을 주고받을 때 하루의 무게가 한결 가벼워지는 것 같아요.",
    ],
  },
  "relationship.shared_discovery": {
    family: "relationship",
    label: "함께하는 새로운 경험",
    description: "좋아하는 사람과 새로운 곳·새로운 일을 같이 경험하고 구경하는 것",
    frameworkIds: ["gratitude.find-remind-bind", "savoring"],
    basis: "함께한 새로운 경험은 관계를 다시 떠올리게 하는 좋은 기억이 돼요.",
    variants: [
      "좋아하는 사람과 새로운 곳이나 새로운 일을 함께 경험할 때 설렘이 커지는 것 같아요.",
      "{person:와} 함께 {place:을} 둘러보는 시간처럼, 같이 무언가를 발견하는 경험이 나에게 특별한가 봐요.",
      "함께 처음 해보는 경험이 관계를 더 가깝게 만들어 준다고 느끼는 것 같아요.",
    ],
  },
  "relationship.reconnection": {
    family: "relationship",
    label: "다시 이어지는 관계",
    description: "오랜만에 연락하거나 만나 관계가 여전히 이어져 있음을 확인하는 것",
    frameworkIds: ["gratitude.find-remind-bind"],
    basis: "감사는 소중한 관계를 다시 떠올리고 이어 주는 역할을 해요.",
    variants: [
      "오랜만에 다시 연락이 닿거나 만나는 순간에 관계의 소중함을 새삼 느끼는 것 같아요.",
      "{person:와} 다시 시간을 보낸 것처럼, 이어져 있던 관계를 확인하는 순간이 나에게 큰 의미인가 봐요.",
      "자주 보지 못해도 여전히 편한 사람이 있다는 게 나를 든든하게 하는 것 같아요.",
    ],
  },

  // ── 돌봄과 도움 ───────────────────────────────────────────────────────────
  "relationship.being_remembered": {
    family: "care",
    label: "나를 생각해 준 마음",
    description: "누군가 나를 떠올리고 챙겨 준 마음, 선물·연락·안부에 담긴 의도",
    frameworkIds: ["gratitude.benefit-appraisal"],
    basis: "감사는 받은 것 자체보다 '나를 위한 진심'을 느낄 때 더 커진다고 해요.",
    variants: [
      "누군가 나를 떠올리고 챙겨 주었다는 사실 자체가 나에게 크게 와닿는 것 같아요.",
      "{person:이} 나를 생각해 준 것처럼, 받은 것보다 그 마음이 더 오래 남는 편인가 봐요.",
      "누군가 나를 기다리거나 반겨 줄 때, 내가 소중한 존재라는 걸 느끼는 것 같아요.",
    ],
  },
  "relationship.time_given": {
    family: "care",
    label: "시간을 내준 마음",
    description: "바쁜 와중에도 누군가 나를 위해 시간과 수고를 들여 준 것",
    frameworkIds: ["gratitude.benefit-appraisal"],
    basis: "감사는 상대가 나를 위해 들인 수고를 어떻게 느끼는지에 따라 달라져요.",
    variants: [
      "바쁜 와중에 누군가 나를 위해 시간을 내주었다는 것이 나에게 특별하게 느껴지는 것 같아요.",
      "{person:이} 기꺼이 시간을 내준 것처럼, 나를 위해 써 준 시간과 수고를 소중히 여기는 편인가 봐요.",
      "누군가의 시간을 나눠 받았다고 느낄 때 관계가 더 단단해진다고 느끼는 것 같아요.",
    ],
  },
  "value.belonging": {
    family: "relationship",
    label: "소속감",
    description: "한 관계나 모임, 팀 안에 자연스럽게 속해 있다는 느낌",
    frameworkIds: ["sdt.needs"],
    basis: "어딘가에 속해 있다는 느낌은 관계에 대한 기본적인 심리적 욕구와 연결돼요.",
    variants: [
      "어떤 모임이나 관계 안에 자연스럽게 속해 있다고 느낄 때 마음이 안정되는 것 같아요.",
      "함께하는 사람들 사이에 내 자리가 있다고 느끼는 게 나에게 중요한가 봐요.",
      "{person:와} 같은 편이라고 느끼는 순간처럼, 함께 묶여 있다는 감각이 나에게 힘이 되는 것 같아요.",
    ],
  },
  "value.receiving_care": {
    family: "care",
    label: "배려받는 느낌",
    description: "작은 도움이나 배려, 친절을 받아 존중받는다고 느낀 것",
    frameworkIds: ["gratitude.benefit-appraisal"],
    basis: "감사는 상대의 마음, 들인 수고, 실제 도움을 어떻게 느끼는지에 따라 달라져요.",
    variants: [
      "작은 배려를 받았을 때 내가 존중받고 있다고 느끼는 것 같아요.",
      "{person:의} 배려처럼, 말없이 건네진 친절이 나에게 오래 남는 편인가 봐요.",
      "누군가 내 상황을 먼저 알아봐 줄 때 마음이 놓이는 것 같아요.",
    ],
  },
  "value.practical_help": {
    family: "care",
    label: "일상을 덜어 주는 도움",
    description: "누군가의 구체적인 도움 덕분에 해야 할 일이 한결 수월해진 경험",
    frameworkIds: ["gratitude.benefit-appraisal"],
    basis: "감사는 받은 도움이 나에게 실제로 얼마나 도움이 되었는지와도 관련이 있어요.",
    variants: [
      "구체적인 도움 덕분에 할 일이 수월해질 때 고마움을 크게 느끼는 편인가 봐요.",
      "{person:의} 도움처럼, 실제로 내 짐을 덜어 주는 손길이 나에게 큰 힘이 되는 것 같아요.",
      "혼자 하지 않아도 된다는 걸 느끼는 순간이 나를 든든하게 하는 것 같아요.",
    ],
  },
  "value.care": {
    family: "care",
    label: "마음을 표현하는 돌봄",
    description: "내가 누군가를 챙기고 마음을 행동으로 표현한 것",
    frameworkIds: ["values.benevolence"],
    basis: "가까운 사람의 안녕을 챙기는 것은 사람들이 중요하게 여기는 기본 가치 중 하나예요.",
    variants: [
      "누군가를 챙기고 마음을 행동으로 표현할 때 나도 따뜻해지는 것 같아요.",
      "{person:을} 챙긴 것처럼, 아끼는 사람에게 마음을 건네는 순간이 나에게 의미 있는 편인가 봐요.",
      "받는 것만큼 주는 것에서도 기쁨을 느끼는 편인 것 같아요.",
    ],
  },
  "value.contribution": {
    family: "care",
    label: "누군가에게 도움이 된 나",
    description: "내가 다른 사람에게 도움이나 힘이 되어 준 경험",
    frameworkIds: ["values.benevolence", "sdt.needs"],
    basis: "다른 사람에게 보탬이 되는 경험은 돌봄의 가치, 그리고 '해낼 수 있다'는 감각과 연결돼요.",
    variants: [
      "내가 누군가에게 도움이 되었다고 느낄 때 뿌듯함이 크게 남는 것 같아요.",
      "{person:에게} 힘이 되어 준 것처럼, 내가 할 수 있는 걸 나눌 때 보람을 느끼는 편인가 봐요.",
      "다른 사람의 하루를 조금 낫게 만드는 일이 나에게 의미 있는 것 같아요.",
    ],
  },

  // ── 공간과 환경 ───────────────────────────────────────────────────────────
  "environment.atmosphere": {
    family: "environment",
    label: "공간의 분위기",
    description: "빛, 소리, 색감, 음악 등 장소의 전체적인 분위기",
    frameworkIds: ["kssas.environmental"],
    basis: "주변 환경이 내 마음에 준 영향을 알아차리는 '환경적 자기인식' 관점이에요.",
    variants: [
      "빛과 소리, 색감처럼 공간의 분위기가 내 기분에 큰 영향을 주는 것 같아요.",
      "{place:처럼} 분위기가 좋은 공간에 있을 때 마음이 한결 느긋해지는 편인가 봐요.",
      "머무는 곳의 공기와 분위기가 마음에 들 때 하루가 더 좋게 기억되는 것 같아요.",
    ],
  },
  "environment.familiarity": {
    family: "environment",
    label: "익숙한 공간",
    description: "집, 동네, 단골 가게처럼 익숙하고 예측 가능한 공간이 주는 편안함",
    frameworkIds: ["kssas.environmental"],
    basis: "주변 환경이 내 마음에 준 영향을 알아차리는 '환경적 자기인식' 관점이에요.",
    variants: [
      "익숙하고 편한 공간에서 마음이 가장 쉽게 풀리는 것 같아요.",
      "{place:처럼} 잘 아는 곳에 있을 때 긴장을 내려놓기 쉬운 편인가 봐요.",
      "예측할 수 있는 익숙한 환경이 나에게 안정감을 주는 것 같아요.",
    ],
  },
  "environment.focus": {
    family: "environment",
    label: "몰입을 돕는 공간",
    description: "도서관, 독서실처럼 집중하거나 한 가지 일에 마음을 모으기 쉬운 장소",
    frameworkIds: ["kssas.environmental", "flow"],
    basis: "어떤 환경에서 집중이 잘 되는지 알아차리는 것도 나를 아는 방법이에요.",
    variants: [
      "한 가지에 마음을 모을 수 있는 공간이 있을 때 할 일을 더 잘 해내는 것 같아요.",
      "{place:처럼} 집중을 돕는 곳에 있으면 버거운 일도 차분히 마주하게 되는 편인가 봐요.",
      "주변이 정돈된 환경에서 생각이 맑아지는 것 같아요.",
    ],
  },
  "environment.discovery": {
    family: "environment",
    label: "새로운 장소",
    description: "낯선 동네나 처음 가 본 곳을 둘러보고 구경하며 발견하는 즐거움",
    frameworkIds: ["restoration", "kssas.environmental"],
    basis: "새롭고 흥미로운 장소는 일상에서 벗어나 주의를 회복하게 도와준다고 해요.",
    variants: [
      "낯선 곳을 둘러보며 새로운 걸 발견할 때 마음이 환기되는 것 같아요.",
      "{place:처럼} 구경할 거리가 많은 곳을 걸을 때 설렘을 느끼는 편인가 봐요.",
      "익숙한 일상에서 벗어나 새로운 풍경을 만나는 게 나에게 활력이 되는 것 같아요.",
    ],
  },
  "environment.nature": {
    family: "environment",
    label: "자연의 변화",
    description: "햇빛, 바람, 날씨, 계절, 하늘, 나무처럼 자연이 만드는 감각",
    frameworkIds: ["restoration", "kssas.environmental"],
    basis: "자연 속에 있는 경험은 지친 주의력을 회복시키는 데 도움이 된다고 알려져 있어요.",
    variants: [
      "햇빛, 바람, 날씨 같은 자연의 변화를 느낄 때 마음이 가벼워지는 것 같아요.",
      "{place:에서} 바깥 공기를 느낀 것처럼, 자연 가까이 있을 때 마음이 쉬는 편인가 봐요.",
      "계절과 날씨를 알아차리는 작은 순간이 나에게 여유를 주는 것 같아요.",
    ],
  },
  "environment.eased_routine": {
    family: "environment",
    label: "한결 편해진 일상",
    description: "이동이나 평소 일과에서 시간과 수고가 줄어든 경험",
    frameworkIds: ["kssas.environmental"],
    basis: "생활 조건의 작은 변화가 내 마음에 준 영향을 알아차리는 관점이에요.",
    variants: [
      "평소의 이동이나 일과가 조금만 수월해져도 하루 전체가 가벼워지는 것 같아요.",
      "반복되는 일상에서 수고가 줄어드는 순간을 크게 고마워하는 편인가 봐요.",
      "일상의 작은 불편이 풀릴 때 마음에도 여유가 생기는 것 같아요.",
    ],
  },

  // ── 활동과 경험 ───────────────────────────────────────────────────────────
  "activity.absorption": {
    family: "activity",
    label: "몰입",
    description: "시간 가는 줄 모르고 한 가지에 집중하고 빠져드는 경험",
    frameworkIds: ["flow"],
    basis: "적당히 도전적인 일에 깊이 빠져드는 '몰입'은 그 자체로 만족감을 준다고 해요.",
    variants: [
      "시간 가는 줄 모르고 한 가지에 빠져드는 경험이 나를 채워 주는 것 같아요.",
      "좋아하는 일에 몰입할 때 잡념이 사라지고 마음이 맑아지는 편인가 봐요.",
      "온전히 집중하는 시간 자체가 나에게 쉼이 되는 것 같아요.",
    ],
  },
  "activity.completion": {
    family: "activity",
    label: "마무리한 감각",
    description: "과제, 일, 계획을 끝내거나 해냈다는 느낌",
    frameworkIds: ["sdt.needs"],
    basis: "'해낼 수 있다'는 유능감은 기본적인 심리적 욕구 중 하나예요.",
    variants: [
      "무언가를 끝까지 마무리했을 때의 개운함이 나에게 큰 힘이 되는 것 같아요.",
      "완벽하지 않아도 끝냈다는 감각이 나를 앞으로 나아가게 하는 편인가 봐요.",
      "해야 할 일을 하나 마무리할 때 마음의 짐도 함께 내려놓게 되는 것 같아요.",
    ],
  },
  "activity.incremental_progress": {
    family: "activity",
    label: "조금씩 해나가는 뿌듯함",
    description: "할 일을 작은 단계로 나누어 차근차근 앞으로 나아가는 과정의 만족감",
    frameworkIds: ["sdt.needs"],
    basis: "조금씩 나아지고 있다는 감각은 '해낼 수 있다'는 유능감을 키워 줘요.",
    variants: [
      "큰일도 작은 단계로 나누어 하나씩 해나갈 때 뿌듯함을 느끼는 것 같아요.",
      "차근차근 앞으로 나아가고 있다는 감각이 나를 안심시키는 편인가 봐요.",
      "조금씩이라도 해내고 있다는 걸 알아차릴 때 힘이 나는 것 같아요.",
    ],
  },
  "activity.growth": {
    family: "activity",
    label: "배움과 성장",
    description: "새롭게 배우거나 이전보다 나아졌다는 느낌",
    frameworkIds: ["sdt.needs"],
    basis: "배우고 성장하는 경험은 유능감과 자율성 같은 기본 욕구와 연결돼요.",
    variants: [
      "새로운 걸 배우거나 어제보다 나아졌다고 느낄 때 기쁨이 커지는 것 같아요.",
      "내가 조금씩 성장하고 있다는 걸 확인하는 순간이 나에게 중요한가 봐요.",
      "몰랐던 걸 알게 되는 경험 자체를 즐기는 편인 것 같아요.",
    ],
  },
  "activity.savoring": {
    family: "activity",
    label: "천천히 누리기",
    description: "좋은 순간을 서두르지 않고 충분히 머물며 음미하는 것",
    frameworkIds: ["savoring"],
    basis: "좋은 순간에 주의를 머물며 충분히 누리는 '음미하기'는 긍정적인 경험을 더 오래 남게 해요.",
    variants: [
      "좋은 순간을 서두르지 않고 충분히 누릴 때 행복이 더 오래 남는 것 같아요.",
      "작은 즐거움에 천천히 머무는 시간이 나에게 쉼이 되는 편인가 봐요.",
      "지금 이 순간을 음미할 수 있을 때 마음이 가장 편안해지는 것 같아요.",
    ],
  },
  "activity.sensory_pleasure": {
    family: "activity",
    label: "감각의 즐거움",
    description: "맛있는 음식, 따뜻한 온기, 향기, 소리처럼 지금 몸의 감각으로 느끼는 즐거움",
    frameworkIds: ["savoring"],
    basis: "맛·소리·향 같은 감각에 주의를 기울이는 것도 좋은 순간을 음미하는 방법이에요.",
    variants: [
      "맛, 소리, 온기처럼 감각으로 느끼는 작은 즐거움이 하루의 기분을 바꿔 주는 것 같아요.",
      "좋아하는 감각을 온전히 느끼는 순간이 나에게 작은 행복이 되는 편인가 봐요.",
      "감각을 깨우는 작은 경험 하나로도 기분이 달라지는 것 같아요.",
    ],
  },
  "activity.reminiscence": {
    family: "activity",
    label: "추억을 떠올리는 즐거움",
    description: "노래·장소·사진 등을 계기로 예전의 좋은 기억이 떠오르는 경험",
    frameworkIds: ["savoring"],
    basis: "지난 좋은 기억을 다시 떠올리며 누리는 것도 '음미하기'의 한 방식이에요.",
    variants: [
      "예전의 좋은 기억이 떠오르는 순간이 지금의 나에게도 따뜻한 힘이 되는 것 같아요.",
      "{place:에서} 옛 기억을 만난 것처럼, 지나간 시간을 다시 음미하는 순간을 소중히 여기는 편인가 봐요.",
      "작은 계기로 떠오른 추억 하나가 하루를 부드럽게 만들어 주는 것 같아요.",
    ],
  },

  // ── 인정과 용기 ───────────────────────────────────────────────────────────
  "value.recognition": {
    family: "care",
    label: "인정받는 느낌",
    description: "내 노력이나 의견을 누군가 알아봐 주고 좋게 받아 준 경험",
    frameworkIds: ["sdt.needs", "gratitude.benefit-appraisal"],
    basis: "내 노력이 받아들여진다는 느낌은 '해낼 수 있다'는 유능감과 관계 속 연결감을 함께 채워 줘요.",
    variants: [
      "내 노력이나 생각을 누군가 알아봐 줄 때 큰 힘을 얻는 것 같아요.",
      "{person:이} 내 수고를 알아준 것처럼, 애쓴 부분을 인정받는 순간이 나에게 오래 남는 편인가 봐요.",
      "내 의견이 좋게 받아들여질 때 다음에도 말해 볼 용기가 생기는 것 같아요.",
    ],
  },
  "self.courage": {
    family: "self",
    label: "용기를 낸 나",
    description: "떨리거나 망설여졌지만 말하고 시도해 본 나의 선택과 용기",
    frameworkIds: ["kssas.public", "sdt.needs"],
    basis: "그 장면에서 드러난 나의 선택과 태도를 알아차리는 관점이에요. 스스로 선택했다는 감각은 자율성과 연결돼요.",
    variants: [
      "떨려도 한번 해 보기로 한 순간에 나 자신이 조금 더 믿음직스러워지는 것 같아요.",
      "망설임을 넘어 내 생각을 표현했을 때 뿌듯함을 크게 느끼는 편인가 봐요.",
      "결과보다 용기를 냈다는 사실 자체가 나에게 의미 있는 것 같아요.",
    ],
  },

  // ── 가치와 리듬 ───────────────────────────────────────────────────────────
  "value.choice": {
    family: "value",
    label: "나의 선택과 속도",
    description: "내가 원하는 방식과 속도를 스스로 고르는 것, 혼자만의 시간",
    frameworkIds: ["sdt.needs"],
    basis: "스스로 선택하고 있다는 '자율성'은 기본적인 심리적 욕구 중 하나예요.",
    variants: [
      "내가 원하는 방식과 속도를 스스로 고를 수 있을 때 마음이 편안해지는 것 같아요.",
      "누가 정해 준 일정보다 내가 고른 시간에서 더 큰 만족을 느끼는 편인가 봐요.",
      "스스로 결정했다는 감각이 하루를 내 것으로 만들어 주는 것 같아요.",
    ],
  },
  "value.balance": {
    family: "value",
    label: "잠깐 멈추는 균형",
    description: "바쁜 흐름에서 잠시 멈추고 쉬며 균형을 회복하는 것",
    frameworkIds: ["restoration"],
    basis: "해야 할 일에서 잠시 벗어나는 경험은 지친 주의력을 회복시켜 준다고 해요.",
    variants: [
      "바쁜 흐름 속에서 잠깐 멈추는 시간이 나의 균형을 지켜 주는 것 같아요.",
      "해야 할 일에서 잠시 떨어져 숨 돌리는 순간이 나에게 꼭 필요한가 봐요.",
      "쉼과 일 사이의 균형이 맞을 때 마음이 한결 안정되는 것 같아요.",
    ],
  },
  "value.time_margin": {
    family: "value",
    label: "생겨난 시간의 여유",
    description: "시간이 절약되거나 서두르지 않아도 돼서 생긴 여유",
    frameworkIds: ["sdt.needs"],
    basis: "내 속도로 움직일 수 있는 여유는 스스로 하루를 꾸려 간다는 자율성과 연결돼요.",
    variants: [
      "서두르지 않아도 되는 시간의 여유가 생길 때 하루를 더 차분하게 보내는 것 같아요.",
      "조금이라도 시간이 남을 때 내 속도로 움직일 수 있어서 마음이 편해지는 편인가 봐요.",
      "쫓기지 않는 아침이나 저녁이 나에게 생각보다 중요한 것 같아요.",
    ],
  },

  // ── 감정 ──────────────────────────────────────────────────────────────────
  "emotion.relief": {
    family: "emotion",
    label: "마음을 놓는 순간",
    description: "긴장이나 걱정이 풀리고 안도하는 경험",
    frameworkIds: ["kssas.private"],
    basis: "그 순간 내 감정과 반응을 그대로 알아차리는 '내면의 자기인식' 관점이에요.",
    variants: [
      "긴장이 풀리는 순간을 통해, 내가 그동안 꽤 애쓰고 있었다는 걸 알아차리는 것 같아요.",
      "긴장을 내려놓을 수 있는 순간이 나에게 생각보다 큰 고마움으로 남는 편인가 봐요.",
      "마음을 놓을 수 있는 작은 순간이 나에게 필요한 쉼이 되는 것 같아요.",
    ],
  },
  "emotion.anticipation": {
    family: "emotion",
    label: "기대와 설렘",
    description: "앞으로 다가올 일을 기다리고 기대하는 마음, 설렘",
    frameworkIds: ["savoring", "kssas.private"],
    basis: "다가올 좋은 일을 미리 떠올리며 누리는 것도 '음미하기'의 한 방식이에요.",
    variants: [
      "앞으로 다가올 일을 기대하는 마음이 지금의 하루에도 힘을 주는 것 같아요.",
      "기다려지는 일이 있을 때 일상이 한결 생기 있어지는 편인가 봐요.",
      "작은 계획 하나로도 하루가 기대되는 걸 보면, 설렘이 나에게 중요한 에너지인 것 같아요.",
    ],
  },
  "emotion.mixed": {
    family: "emotion",
    label: "함께 있는 여러 감정",
    description: "좋음과 아쉬움처럼 서로 다른 감정이 함께 있는 경험",
    frameworkIds: ["kssas.private"],
    basis: "한 가지로 정리되지 않는 감정도 있는 그대로 알아차리는 '내면의 자기인식' 관점이에요.",
    variants: [
      "좋음과 아쉬움이 함께 있어도, 그 안에서 고마운 부분을 찾아낼 수 있는 것 같아요.",
      "한 가지 감정으로 정리되지 않는 하루도 그대로 받아들일 때 마음이 편해지는 편인가 봐요.",
      "복잡한 마음속에서도 좋았던 순간을 놓치지 않으려는 마음이 나에게 있는 것 같아요.",
    ],
  },

  // ── 나를 돌보는 방식 ──────────────────────────────────────────────────────
  "self.support": {
    family: "self",
    label: "나를 안정시키는 조건",
    description: "마음이 무거운 날 나에게 도움이 되는 환경과 행동",
    frameworkIds: ["self-distancing.observer"],
    basis: "한 걸음 떨어져 보면, 힘든 날에도 무엇이 나를 붙잡아 주었는지 알아볼 수 있어요.",
    variants: [
      "마음이 무거운 날에는 작은 행동 하나가 나를 붙잡아 준다는 걸 알아차린 것 같아요.",
      "힘든 하루에도 나를 버티게 해 주는 것이 무엇인지 알아 두는 게 나에게 도움이 되는 것 같아요.",
      "지친 날 나를 다독이는 나만의 방법이 있다는 게 든든하게 느껴지는 편인가 봐요.",
    ],
  },
  "self.compassion": {
    family: "self",
    label: "나를 이해하는 태도",
    description: "힘든 순간이나 완벽하지 않은 나를 판단하지 않고 이해하는 관점",
    frameworkIds: ["self-compassion"],
    basis: "힘든 순간의 나를 다그치기보다 친절하게 대하는 태도를 '자기자비'라고 해요.",
    variants: [
      "힘든 순간의 나를 다그치기보다 이해해 줄 때 마음이 조금 가벼워지는 것 같아요.",
      "완벽하지 않은 나에게도 괜찮다고 말해 주는 게 나에게 필요한가 봐요.",
      "애쓴 나를 알아봐 주는 순간에 다시 힘을 내게 되는 것 같아요.",
    ],
  },
};

export const LENS_IDS = Object.keys(LENSES) as (keyof typeof LENSES)[];

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Returns all source citations used by the given framework IDs (deduplicated).
 */
export function sourcesFor(frameworkIds: string[]): Array<LensSource & { framework: string }> {
  const seen = new Set<string>();
  const result: Array<LensSource & { framework: string }> = [];
  for (const id of frameworkIds) {
    const sourceKey = FRAMEWORKS[id]?.source;
    if (!sourceKey || seen.has(sourceKey)) continue;
    seen.add(sourceKey);
    result.push({ ...SOURCES[sourceKey], framework: FRAMEWORKS[id].label });
  }
  return result;
}

/**
 * Maps a lens family to the user-facing category label used in Discoveries.
 */
export const FAMILY_TO_CATEGORY: Record<LensFamily, string> = {
  relationship: "사람",
  care: "사람",
  environment: "장소",
  activity: "활동",
  emotion: "감정",
  self: "나",
  value: "나",
};
