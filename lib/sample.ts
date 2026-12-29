/**
 * 둘러보기용 샘플 기록 — 모두 지어낸 일기다. 실제 사람의 글이 아니다.
 * 로그인 화면의 "샘플 기록으로 먼저 둘러보기"가 새 계정을 만들어 채운다.
 */

import type { Moods } from "@/lib/emotions";

export const SAMPLE_DOMAIN = "@sample.invalid";

export interface SampleEntry {
  daysAgo: number;
  content: string;
  tags: string[];
  moods: Moods;
  savor?: { lensId: string; variant: number; angle: string; ack: string; question: string; evidence: string[]; reply?: string };
  reframe?: { ack: string; view: string; question: string; clue: string | null; evidence: string[]; bookId?: string; idea?: string };
}

export const SAMPLE_ENTRIES: SampleEntry[] = [
  {
    daysAgo: 1,
    content: "발표 준비가 덜 돼서 하루 종일 조마조마했다. 그래도 저녁에 룸메이트가 연습을 들어 줘서 조금 진정됐다.",
    tags: ["활동", "발표"],
    moods: { tension: 80, anxiety: 60, gratitude: 40 },
    reframe: {
      ack: "발표 준비가 덜 된 것 같아 하루 종일 조마조마했네요.",
      view: "떨린다는 건 준비가 부족해서일 수도 있지만, 그만큼 잘하고 싶은 발표라는 뜻일 수도 있어요.",
      question: "연습을 들어 준 룸메이트라면, 지금 발표의 어떤 점이 이미 괜찮다고 말해 줄까요?",
      clue: "저녁에 룸메이트가 연습을 들어 줘서",
      evidence: ["하루 종일 조마조마했다"],
      bookId: "burns-cbt-007",
      idea: "불안하다는 느낌이 곧 일이 잘못되고 있다는 증거는 아니라는 생각이에요.",
    },
  },
  {
    daysAgo: 2,
    content: "수업이 끝나고 지호랑 학교 앞에서 떡볶이를 먹었다. 별 얘기도 안 했는데 둘 다 계속 웃었다.",
    tags: ["사람", "떡볶이"],
    moods: { joy: 80, love: 50 },
    savor: {
      lensId: "relationship.shared_energy", variant: 0, angle: "person_lens",
      ack: "지호랑 떡볶이를 먹으면서 별 얘기 없이도 계속 웃었네요.",
      question: "지호와 웃던 그 시간에서 무엇이 가장 편했나요?",
      evidence: ["둘 다 계속 웃었다"], reply: "잘 보이려고 애쓰지 않아도 되는 거.",
    },
  },
  {
    daysAgo: 4,
    content: "과제 하나를 드디어 끝냈다. 완벽하진 않지만 제출 버튼을 누르니까 후련했다.",
    tags: ["활동", "과제"],
    moods: { relief: 80, pride: 60, fatigue: 40, custom: ["후련함"] },
    savor: {
      lensId: "activity.completion", variant: 0, angle: "inner_state",
      ack: "완벽하진 않아도 과제를 끝내고 제출 버튼을 눌렀네요.",
      question: "제출 버튼을 누른 순간, 마음에 가장 크게 남은 건 무엇이었나요?",
      evidence: ["제출 버튼을 누르니까 후련했다"],
    },
  },
  {
    daysAgo: 6,
    content: "동아리 회의에서 내 의견이 그냥 넘어갔다. 집에 오는 길에 내가 말을 이상하게 했나 계속 생각했다.",
    tags: ["사람", "동아리"],
    moods: { disappointment: 70, anxiety: 50 },
    reframe: {
      ack: "의견이 그냥 넘어가서 집에 오는 내내 마음이 쓰였네요.",
      view: "말을 이상하게 해서가 아니라, 회의가 바빠서 미처 다뤄지지 못했을 수도 있어요.",
      question: "회의에서 내 의견이 넘어간 까닭으로, 내 말솜씨 말고 떠오르는 건 무엇이 있나요?",
      clue: null,
      evidence: ["내 의견이 그냥 넘어갔다"],
      bookId: "burns-cbt-010",
      idea: "내 탓이 아닌 일까지 내 책임으로 여기고 있지 않은지 살펴보자는 생각이에요.",
    },
  },
  {
    daysAgo: 7,
    content: "엄마가 반찬을 택배로 보내 주셨다. 멸치볶음 통에 작은 쪽지가 붙어 있었다.",
    tags: ["사람", "가족"],
    moods: { gratitude: 90, moved: 70, loneliness: 20 },
    savor: {
      lensId: "relationship.being_remembered", variant: 0, angle: "enabling_condition",
      ack: "엄마가 보내 주신 멸치볶음 통에 작은 쪽지가 붙어 있었네요.",
      question: "그 작은 쪽지에서 무엇이 가장 고마웠나요?",
      evidence: ["작은 쪽지가 붙어 있었다"],
    },
  },
  {
    daysAgo: 9,
    content: "해 질 무렵에 한강을 혼자 걸었다. 바람이 차가웠는데 하늘이 분홍색이라 한참 서 있었다.",
    tags: ["장소", "산책"],
    moods: { calm: 80, satisfaction: 50 },
    savor: {
      lensId: "environment.nature", variant: 0, angle: "place_lens",
      ack: "해 질 무렵 한강에서 분홍색 하늘을 한참 바라봤네요.",
      question: "한강에서 한참 서 있게 한 건 어떤 점이었나요?",
      evidence: ["하늘이 분홍색이라 한참 서 있었다"],
    },
  },
  {
    daysAgo: 11,
    content: "점심에 동기들이랑 새로 생긴 카페에 갔다. 다 같이 메뉴를 하나씩 시켜서 나눠 먹었다.",
    tags: ["사람", "장소", "카페"],
    moods: { excitement: 60, joy: 70 },
    savor: {
      lensId: "relationship.shared_presence", variant: 0, angle: "person_lens",
      ack: "동기들과 새로 생긴 카페에서 메뉴를 하나씩 나눠 먹었네요.",
      question: "다 같이 나눠 먹던 그 자리에서 어떤 점이 좋았나요?",
      evidence: ["하나씩 시켜서 나눠 먹었다"],
    },
  },
  {
    daysAgo: 13,
    content: "아침부터 비가 와서 아무것도 하기 싫었다. 누워서 핸드폰만 봤다.",
    tags: [],
    moods: { lethargy: 80, sadness: 30 },
    reframe: {
      ack: "비 오는 날, 아무것도 하기 싫은 마음으로 하루를 보냈네요.",
      view: "아무것도 안 한 날이 아니라, 몸이 쉬자고 말한 날이었을 수도 있어요.",
      question: "누워 있던 하루 중에 5분만 바꿔 본다면, 가장 가볍게 해 볼 수 있는 건 무엇일까요?",
      clue: null,
      evidence: ["아무것도 하기 싫었다"],
      bookId: "burns-cbt-012",
      idea: "의욕이 생겨야 움직이는 게 아니라, 작게 움직이면 의욕이 따라오기도 한다는 생각이에요.",
    },
  },
  {
    daysAgo: 16,
    content: "오랜만에 고등학교 친구한테 먼저 연락이 왔다. 두 시간이나 통화했다.",
    tags: ["사람", "친구"],
    moods: { joy: 70, tenderness: 60 },
    savor: {
      lensId: "relationship.reconnection", variant: 0, angle: "person_lens",
      ack: "고등학교 친구가 먼저 연락해서 두 시간이나 통화했네요.",
      question: "두 시간 통화하는 동안 무엇이 가장 반가웠나요?",
      evidence: ["먼저 연락이 왔다"],
    },
  },
  {
    daysAgo: 20,
    content: "도서관에서 세 시간 동안 한 번도 핸드폰을 안 봤다. 이런 날이 있네.",
    tags: ["장소", "활동", "공부"],
    moods: { pride: 70, satisfaction: 60 },
    savor: {
      lensId: "activity.absorption", variant: 0, angle: "enabling_condition",
      ack: "도서관에서 세 시간 동안 핸드폰을 한 번도 안 봤네요.",
      question: "그 세 시간을 가능하게 한 건 무엇이었나요?",
      evidence: ["한 번도 핸드폰을 안 봤다"],
    },
  },
];
