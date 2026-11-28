"""문제 점검표 엑셀 만들기: 사용법 · 점검표(문제) · 개념 · 생성기 샘플"""
import json
import re
import sys

from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.worksheet.datavalidation import DataValidation

SRC, OUT = sys.argv[1], sys.argv[2]
data = json.load(open(SRC, encoding="utf-8"))

SUBJECT = {"math": "수학", "english": "영어", "korean_history": "한국사", "world_history": "세계사"}
TYPE = {"input": "입력", "choice": "객관식", "order": "순서 배열", "match": "짝짓기", "point": "점 찍기"}
LEVEL = ["기본", "응용", "도전"]

FONT = "Arial"
HEAD_FILL = PatternFill("solid", fgColor="3B4A6B")
INPUT_FILL = PatternFill("solid", fgColor="FFF4C2")  # 직접 적는 칸
BAD_FILL = PatternFill("solid", fgColor="FDE2E2")
thin = Side(style="thin", color="D9D9D9")
BORDER = Border(left=thin, right=thin, top=thin, bottom=thin)
WRAP = Alignment(wrap_text=True, vertical="top")
CENTER = Alignment(horizontal="center", vertical="top", wrap_text=True)


def plain(s):
    """수식 표기($…$, \\times 등)와 강조 표시를 읽기 쉬운 글자로"""
    s = str(s or "")
    for a, b in [("\\times", "×"), ("\\div", "÷"), ("\\pi", "π"), ("\\Rightarrow", "⇒"), ("\\;", " "),
                 ("\\cdots", "…"), ("\\,", " ")]:
        s = s.replace(a, b)
    s = s.replace("^2", "²").replace("^3", "³")
    s = re.sub(r"\[\[(.+?)\]\]", r"\1", s)
    s = s.replace("**", "").replace("$", "")
    return re.sub(r"[ \t]+", " ", s).strip()


def fn_label(expr):
    e = expr.replace("*", "").replace(" ", "")
    return "y = " + ("x" if e == "1x" else e)


def describe_figure(fig, kind="graph"):
    if not fig:
        return ""
    parts = []
    if fig.get("type") == "table":
        return "표: " + " / ".join(" | ".join(r) for r in fig["rows"])
    if fig.get("type") == "flow":
        return "원인 → 사건 → 결과 흐름도"
    for f in fig.get("functions", []):
        lab = f.get("label") or ""
        parts.append(fn_label(f["fn"]) if plain(lab).replace(" ", "") == fn_label(f["fn"]).replace(" ", "") else f"{lab} {fn_label(f['fn'])}".strip())
    for p in fig.get("points", []):
        label = p.get("label", "")
        xy = f"({p['at'][0]}, {p['at'][1]})"
        parts.append(f"점 {label}" if label == xy else f"점 {label}{xy}")
    for sh in fig.get("shapes", []):
        if "polygon" in sh:
            n = len(sh["polygon"])
            name = {3: "삼각형", 4: "사각형"}.get(n, f"{n}각형")
            parts.append(name + (" (점선)" if sh.get("dash") else "") + (" (색칠)" if sh.get("fill", True) else ""))
        elif "circle" in sh:
            parts.append(f"원 (반지름 {sh['r']})" + (" (점선)" if sh.get("dash") else ""))
        elif "sector" in sh:
            parts.append(f"부채꼴 (반지름 {sh['r']}, {sh['from']}°~{sh['to']}°)")
        elif "segment" in sh:
            (x1, y1), (x2, y2) = sh["segment"]
            circ = next((c for c in fig.get("shapes", []) if "circle" in c), None)
            name = "선분"
            if circ:
                cx, cy = circ["circle"]
                if (x1, y1) == (cx, cy) or (x2, y2) == (cx, cy):
                    name = "반지름 선분"
                elif abs((x1 + x2) / 2 - cx) < 1e-9 and abs((y1 + y2) / 2 - cy) < 1e-9:
                    name = "지름 선분 (중심을 지남)"
            parts.append(name + (" (점선)" if sh.get("dash") else ""))
        elif "right" in sh:
            parts.append("직각 표시")
        if sh.get("label"):
            parts.append(f"글자 '{sh['label']}'")
    head = {"geometry": "도형", "graph": "좌표평면"}.get(fig.get("type", kind), "그림")
    return f"{head}: " + ", ".join(parts)


def choices_text(q, t):
    if t == "choice":
        return "\n".join(f"{'✓ ' if c in q['answer'] else '   '}{plain(c)}" for c in q["choices"])
    if t == "match":
        return "(보기는 오른쪽 말들을 섞어서 보여줌)"
    if t == "order":
        return "(아래 항목을 섞어서 보여줌)"
    return ""


def answer_text(q, t):
    if t == "order":
        return "\n".join(f"{i + 1}. {plain(v)}" for i, v in enumerate(q["items"]))
    if t == "match":
        return "\n".join(f"{plain(l)} → {plain(r)}" for l, r in q["pairs"])
    if t == "point":
        return f"점 ({q['point'][0]}, {q['point'][1]})"
    extra = [a for a in q["answer"][1:] if not re.search(r"cm|㎠", a)]
    return plain(q["answer"][0]) + (f"  (인정: {', '.join(extra)})" if extra else "")


def check_text(chk):
    msgs = [f"✗ {x}" for x in chk["issues"]] + [f"! {x}" for x in chk["warn"]]
    return "\n".join(msgs) if msgs else "통과"


def style_header(ws, widths):
    for i, (title, width) in enumerate(widths, start=1):
        cell = ws.cell(row=1, column=i, value=title)
        cell.font = Font(name=FONT, bold=True, color="FFFFFF")
        cell.fill = HEAD_FILL
        cell.alignment = CENTER
        cell.border = BORDER
        ws.column_dimensions[cell.column_letter].width = width
    ws.row_dimensions[1].height = 30
    ws.freeze_panes = "E2"


def add_mark_validation(ws, col, last_row):
    dv = DataValidation(type="list", formula1='"수정 필요,괜찮음"', allow_blank=True,
                        prompt="수정 필요 / 괜찮음 중에서 고르세요", promptTitle="점검")
    ws.add_data_validation(dv)
    dv.add(f"{col}2:{col}{last_row}")


def write_row(ws, r, values, input_cols, bad=False):
    for c, v in enumerate(values, start=1):
        cell = ws.cell(row=r, column=c, value=v)
        cell.font = Font(name=FONT, size=10)
        cell.alignment = CENTER if c in (1, 2, 3, 5, 7) else WRAP
        cell.border = BORDER
        if c in input_cols:
            cell.fill = INPUT_FILL
    if bad:
        ws.cell(row=r, column=len(values) - 2).fill = BAD_FILL


wb = Workbook()

# ---------- 1. 사용법 ----------
guide = wb.active
guide.title = "사용법"
lines = [
    ("문제 점검표 사용법", True),
    ("", False),
    ("1. '점검표' 탭에서 문제를 하나씩 확인해요. 학생 화면에 나오는 그대로(수식은 읽기 쉬운 글자로 바꿈) 적혀 있어요.", False),
    ("2. 노란 칸 두 개만 채우면 돼요.", False),
    ("    · '수정 필요' 칸: 목록에서 '수정 필요' 또는 '괜찮음'을 고르세요.", False),
    ("    · '수정 메모' 칸: 무엇을 어떻게 고칠지 적어 주세요.", False),
    ("3. '개념' 탭(핵심 · 따라하기 · 떠올려 쓰기 핵심어)과 '생성기 샘플' 탭도 같은 방식이에요.", False),
    ("4. 다 끝나면 이 파일을 대화창에 그대로 올려 주세요. '수정 필요'만 골라서 반영할게요.", False),
    ("", False),
    ("보는 법", True),
    ("· 보기 칸의 ✓ 표시가 정답이에요.", False),
    ("· '자동 점검' 칸: '통과'면 형식 · 계산에 문제 없음. ✗는 오류, !는 확인이 필요한 경고예요.", False),
    ("· 자동 점검은 형식과 계산만 봐요. 사실이 맞는지, 표현이 학생 눈높이에 맞는지는 직접 봐 주세요.", False),
    ("· '구분': 직접 = 처음 푸는 문제, 변형 = 틀리면 이어서 나오는 문제, 도전 = 통과 후 어려운 문제", False),
    ("· '생성기 샘플'은 프로그램이 매번 새로 만드는 문제 중 일부예요. 틀(문장 · 해설 모양)이 괜찮은지 봐 주세요.", False),
    ("", False),
    ("적는 예시", True),
]
for i, (text, bold) in enumerate(lines, start=1):
    cell = guide.cell(row=i, column=1, value=text)
    cell.font = Font(name=FONT, size=14 if i == 1 else 11, bold=bold)
r0 = len(lines) + 1
for c, (h, v) in enumerate([("문제", "①, ②는 모두 정비례 y = ax 의 그래프예요. a 의 값이 더 큰 것은?"),
                            ("수정 필요", "수정 필요"),
                            ("수정 메모", "보기에 '알 수 없다'도 넣어 주세요. 해설에 점 (1, 1)을 그래프에 표시하면 좋겠어요.")], start=1):
    h_cell = guide.cell(row=r0, column=c, value=h)
    h_cell.font = Font(name=FONT, bold=True, color="FFFFFF")
    h_cell.fill = HEAD_FILL
    v_cell = guide.cell(row=r0 + 1, column=c, value=v)
    v_cell.font = Font(name=FONT, size=10)
    v_cell.alignment = WRAP
    if c > 1:
        v_cell.fill = INPUT_FILL
guide.column_dimensions["A"].width = 60
guide.column_dimensions["B"].width = 14
guide.column_dimensions["C"].width = 50
guide.row_dimensions[r0 + 1].height = 45

# ---------- 2. 점검표 (문제) ----------
ws = wb.create_sheet("점검표")
cols = [("번호", 6), ("과목", 8), ("학년", 7), ("개념", 18), ("구분", 7), ("문항 ID", 8), ("유형", 9),
        ("문제", 40), ("그림", 28), ("보기 (✓ 정답)", 26), ("정답", 24), ("힌트", 24), ("해설", 42),
        ("자동 점검", 14), ("수정 필요", 11), ("수정 메모", 40)]
style_header(ws, cols)
r = 2
for entry in data["cards"]:
    c = entry["card"]
    for item in entry["questions"]:
        q, t = item["q"], item["type"]
        fig = q.get("figure") or (q.get("graph") if t == "point" else None)
        fig_txt = describe_figure(fig) if fig is not None else ""
        if t == "point":
            fig_txt = ("좌표평면에 점 찍기. " + fig_txt) if fig_txt and fig_txt != "좌표평면: " else "좌표평면에 점 찍기"
        write_row(ws, r, [r - 1, SUBJECT[c["subject"]], c.get("grade", ""), c["title"], item["set"], q["id"], TYPE[t],
                          plain(q["q"]), fig_txt, choices_text(q, t), answer_text(q, t), plain(q.get("hint", "")),
                          plain(q.get("explain", "")), check_text(item["check"]), "", ""],
                  input_cols=(15, 16), bad=bool(item["check"]["issues"]))
        r += 1
add_mark_validation(ws, "O", r - 1)
ws.auto_filter.ref = f"A1:P{r - 1}"

# ---------- 3. 개념 ----------
wc = wb.create_sheet("개념")
ccols = [("번호", 6), ("과목", 8), ("학년", 7), ("개념", 20), ("단원", 18), ("핵심", 34), ("이럴 때 쓴다", 30),
         ("따라하기", 50), ("그림", 30), ("떠올려 쓰기 질문", 30), ("핵심어", 30), ("수정 필요", 11), ("수정 메모", 40)]
style_header(wc, ccols)
for i, entry in enumerate(data["cards"], start=2):
    c = entry["card"]
    steps = "\n".join(f"{n + 1}. {plain(s)}" for n, s in enumerate(c.get("worked_example", {}).get("steps", [])))
    figs = "\n".join(describe_figure(f) for f in c.get("figures", []))
    write_row(wc, i, [i - 1, SUBJECT[c["subject"]], c.get("grade", ""), c["title"], c.get("track", ""),
                      plain(c["rule_card"]["rule"]), plain(c["rule_card"]["signal"]),
                      f"문제: {plain(c['worked_example']['problem'])}\n{steps}", figs,
                      plain(c.get("recall_prompt", "")), ", ".join(k.split("|")[0] for k in c.get("keywords", [])), "", ""],
              input_cols=(12, 13))
add_mark_validation(wc, "L", len(data["cards"]) + 1)

# ---------- 4. 생성기 샘플 ----------
wg = wb.create_sheet("생성기 샘플")
gcols = [("번호", 6), ("개념", 18), ("생성기", 12), ("난이도", 8), ("유형", 9), ("문제", 36), ("보기 (✓ 정답)", 28),
         ("정답", 16), ("힌트", 26), ("해설", 46), ("자동 점검", 12), ("수정 필요", 11), ("수정 메모", 40)]
style_header(wg, gcols)
for i, g in enumerate(data["generators"], start=2):
    q = g["q"]
    t = q.get("type") or ("choice" if q.get("choices") else "input")
    write_row(wg, i, [i - 1, g["card"], g["generator"], LEVEL[g["level"]], TYPE[t], plain(q["q"]), choices_text(q, t),
                      answer_text(q, t), plain(q.get("hint", "")), plain(q.get("explain", "")), check_text(g["check"]), "", ""],
              input_cols=(12, 13))
add_mark_validation(wg, "L", len(data["generators"]) + 1)
wg.cell(row=len(data["generators"]) + 3, column=2,
        value="※ 생성기는 매번 새 문제를 만들어요. 여기 있는 건 엑셀을 만들 때 뽑은 예시예요. 문장 모양과 해설 방식을 봐 주세요.").font = Font(name=FONT, size=10, italic=True)

wb.active = 1  # 열면 '점검표' 탭부터
wb.save(OUT)
print("saved", OUT, "questions", ws.max_row - 1, "concepts", wc.max_row - 1, "generator rows", len(data["generators"]))
