#!/bin/bash
# HL Journal 버전 2를 내 컴퓨터에서만 실행하는 스크립트 (Mac, Linux)
#
# 하는 일
#   1. 필요한 패키지를 이 폴더 안에 설치한다 (처음 한 번)
#   2. 내 컴퓨터 안에 연습용 DB를 켠다. 팀 Supabase에는 연결하지 않는다
#   3. 앱을 켜고 http://localhost:3002 를 연다
#
# 실행: bash start-local.sh
# 끄기: 터미널에서 Control + C
# 지우기: 이 폴더를 휴지통에 버리면 된다. DB만 비우려면 .local 폴더를 지운다

set -e

APP="$(cd "$(dirname "$0")" && pwd)"
ROOT="$APP/.local"   # DB와 로그. git에는 올라가지 않는다
DB="$ROOT/db"
DB_PORT=5546
APP_PORT=3002
LOCAL_DB="postgresql://postgres:postgres@127.0.0.1:$DB_PORT/postgres?sslmode=disable&pgbouncer=true&connection_limit=1"

# ── 준비물 확인 ──────────────────────────────────────────────
if ! command -v node >/dev/null || ! node -e 'const [a,b]=process.versions.node.split(".").map(Number);process.exit(a>20||(a===20&&b>=9)?0:1)'; then
  echo "Node.js 20.9 이상이 필요해요. https://nodejs.org 에서 LTS 버전을 설치한 뒤 다시 실행해 주세요."
  exit 1
fi
for port in $DB_PORT $APP_PORT; do
  if ! node -e 'const s=require("net").createServer();s.once("error",()=>process.exit(1));s.listen(+process.argv[1],"127.0.0.1",()=>s.close(()=>process.exit(0)))' "$port"; then
    echo "포트 ${port}을 다른 프로그램이 쓰고 있어요. 이미 켜 둔 버전 2가 있으면 끄고 다시 실행해 주세요."
    exit 1
  fi
done

# ── 설정 파일 (처음 한 번) ───────────────────────────────────
if [ ! -f "$APP/.env" ]; then
  KEY=""
  echo
  echo "Gemini API 키를 붙여 넣고 Enter를 누르세요. 입력해도 화면에는 보이지 않아요."
  echo "키가 없으면 그냥 Enter. AI 답장만 빼고 모두 볼 수 있어요."
  read -r -s -p "GEMINI_API_KEY: " KEY || true
  echo
  (umask 077; cat > "$APP/.env" <<EOF
DATABASE_URL="$LOCAL_DB"
DIRECT_URL="$LOCAL_DB"
GEMINI_API_KEY="$KEY"
PINECONE_API_KEY=""
EOF
)
fi

# 다른 DB 주소가 들어 있으면 멈춘다. 표를 만드는 단계가 팀 DB를 건드리면 안 된다.
if [ "$(grep -c -E '^(DATABASE_URL|DIRECT_URL)=.*@127\.0\.0\.1:'"$DB_PORT"'/' "$APP/.env")" != "2" ]; then
  echo "$APP/.env 의 DB 주소가 내 컴퓨터용이 아니에요. 팀 DB를 지키려고 멈췄어요. 새 폴더에 다시 clone해서 실행해 주세요."
  exit 1
fi

# ── 설치 (처음 한 번) ────────────────────────────────────────
mkdir -p "$DB"
if [ ! -d "$APP/node_modules/next" ]; then
  echo "[1/3] 앱 패키지를 설치하는 중... (몇 분 걸릴 수 있어요)"
  (cd "$APP" && npm ci --no-audit --no-fund --loglevel=error)
fi
if [ ! -d "$DB/node_modules/@electric-sql/pglite-socket" ]; then
  (cd "$DB" && npm init -y >/dev/null && npm install --no-audit --no-fund --loglevel=error @electric-sql/pglite@0.6.4 @electric-sql/pglite-socket@0.3.5)
fi

# ── 연습용 DB와 앱 켜기 ──────────────────────────────────────
echo "[2/3] 연습용 DB를 켜는 중..."
(cd "$DB" && exec node node_modules/@electric-sql/pglite-socket/dist/scripts/server.js --db="$DB/data" --port=$DB_PORT --host=127.0.0.1 --max-connections=10) > "$ROOT/db.log" 2>&1 &
DB_PID=$!
trap 'kill $DB_PID 2>/dev/null || true' EXIT

READY=0
for _ in $(seq 1 60); do
  if node -e 'const s=require("net").connect(+process.argv[1],"127.0.0.1");s.on("connect",()=>process.exit(0));s.on("error",()=>process.exit(1))' $DB_PORT; then READY=1; break; fi
  sleep 0.5
done
if [ $READY = 0 ]; then echo "DB가 켜지지 않았어요. $ROOT/db.log 내용을 보여 주세요."; exit 1; fi

cd "$APP"
export DATABASE_URL="$LOCAL_DB" DIRECT_URL="$LOCAL_DB" NEXT_TELEMETRY_DISABLED=1
npx prisma db push --skip-generate > "$ROOT/db-push.log" 2>&1 || { echo "DB 표를 만들지 못했어요. $ROOT/db-push.log 내용을 보여 주세요."; exit 1; }

echo "[3/3] 앱을 켜는 중... 잠시 뒤 http://localhost:$APP_PORT 가 열려요. 끄려면 Control + C"
if command -v open >/dev/null; then (sleep 5; open "http://localhost:$APP_PORT") & fi
npx next dev -p $APP_PORT -H 127.0.0.1
