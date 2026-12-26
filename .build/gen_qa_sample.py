# -*- coding: utf-8 -*-
"""生成《校对测试样本.docx》：把八类校对规则 + 表格序号各铺一遍，另附不该报的反例。"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "pylibs"))
import docx
from docx.shared import Pt
from docx.enum.text import WD_ALIGN_PARAGRAPH

OUT = Path(sys.argv[1] if len(sys.argv) > 1 else "校对测试样本.docx")

d = docx.Document()
st = d.styles["Normal"]
st.font.name = "宋体"
st.font.size = Pt(10.5)


def h(t):
    p = d.add_paragraph()
    r = p.add_run(t)
    r.bold = True
    return p


def t(s):
    return d.add_paragraph(s)


def note(s):
    p = d.add_paragraph()
    r = p.add_run(s)
    r.italic = True
    return p


p = d.add_heading("校对测试样本", level=0)
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
note("用法：把这份文件拖进「校对」，逐条看右边给的建议。每个小标题下面就是对应那一类问题；"
     "写着「不该报」的段落是故意写对的，校对结果里不该出现它们。")

h("一、标点：中文里混了半角标点")
t("今天我们开会,讨论了三件事.")
t("请确认:明天上午九点到场?")
t("材料分三份(正本、副本、存档)")
t("This is a test，and it should use half-width marks.")
note("这一节最后一句是纯英文行里写了全角逗号，也应当被指出来。")

h("二、空格：汉字之间或行内多打了空格")
t("这个 表格 的 数据 需要 重新 核对。")
t("文件名后面多打了  两个空格。")
t("金额 1200.00    元，备注栏空着。")

h("三、易错词（常见笔误）")
t("既使时间很紧，也要按装订顺序核对。")
t("这件事在坐位上讨论过了。")
t("请勿必于周五前回复。")
t("我们以经完成了报歉函的编缉。")
t("布署工作要按排妥当。")
t("因该先接恰对方再谈细节。")
t("他兴高彩烈地说，这事简直莫明其妙。")
t("不能草管人命，更不能病入膏盲。")
poke = d.add_paragraph()
r = poke.add_run("不该报：按装箱单逐件清点，按装卸顺序码放，坐下再谈。")
r.italic = True
note("上面这句是故意写对的：那个短词后面跟的是“箱”“卸”“下”，属于正常说法，不该被当成错词。")

h("四、日期：格式或大小月不对")
t("提交日期：2026-13-05，请改。")
t("另一处写成了 2026/2/30。")
t("还有一处是 2020713，少了一位。")
t("年份写错成了 1899-05-06。")
poke = d.add_paragraph()
r = poke.add_run("不该报：20261102、2026年11月2日、2026-11-02 三种写法都合法。")
r.italic = True

h("五、括号和引号：左右没配上")
t("本次会议（第三季度工作会，到这里只写了左括号。")
t("他说：“明天上午再定，到这里只写了左引号。")
t("附件清单 [1 到这里的左方括号没配上。")
poke = d.add_paragraph()
r = poke.add_run("不该报：（这一句的括号是配平的）「这一句的引号也是配平的」")
r.italic = True

h("六、编号条目后面是空的")
d.add_paragraph("1.")
t("这一条有内容，正常。")
d.add_paragraph("3.")
d.add_paragraph("（二）")

h("七、大小写")
t("hello 世界，这是一行开头小写的文字。")
t("会议到此结束。 next sentence starts with a lowercase letter.")

h("八、负数：核对是否本应为正")
t("本月结余 -3200 元，与上月 -150.50 元对不上。")

h("九、表格：序号断号与日期格式")
cap = d.add_paragraph("表 1（序号应为 1 到 7 连续）")
cap.runs[0].bold = True
rows1 = [
    ("序号", "日期", "责任者", "内容"),
    ("1", "20260712", "法院", "阿帆hi玩日海难看爬架"),
    ("2", "2020713", "检察院", "哈嘻而是通过发给他"),
    ("3", "20260714", "公安局", "市公署[200508]号 放松静静"),
    ("5", "20230312", "第三医院", "中医检〔107〕号 我就佛庵"),
    ("4", "19988805", "第二中学", "秦启"),
    ("5", "", "文旅局", "台账待补"),
    ("6", "", "新鑫公司", "等签字"),
]
tb1 = d.add_table(rows=len(rows1), cols=4)
tb1.style = "Table Grid"
for i, row in enumerate(rows1):
    for j, v in enumerate(row):
        tb1.cell(i, j).text = v

cap = d.add_paragraph("表 2（另一张表，序号 4 和 6 断号）")
cap.runs[0].bold = True
rows2 = [
    ("序号", "事项", "负责人"),
    ("1", "资料归档", "张三"),
    ("2", "现场勘查", "李四"),
    ("4", "预算复核", "王五"),
    ("6", "成果验收", "赵六"),
]
tb2 = d.add_table(rows=len(rows2), cols=3)
tb2.style = "Table Grid"
for i, row in enumerate(rows2):
    for j, v in enumerate(row):
        tb2.cell(i, j).text = v

cap = d.add_paragraph("表 3（序号列纵向合并，合并出来的续行不该被重复编号）")
cap.runs[0].bold = True
rows3 = [
    ("序号", "分项", "金额"),
    ("1", "土建", "120000"),
    ("", "安装", "80000"),
    ("", "装饰", "60000"),
    ("2", "设备", "300000"),
    ("", "调试", "20000"),
]
tb3 = d.add_table(rows=len(rows3), cols=3)
tb3.style = "Table Grid"
for i, row in enumerate(rows3):
    for j, v in enumerate(row):
        tb3.cell(i, j).text = v
tb3.cell(1, 0).merge(tb3.cell(3, 0))
tb3.cell(4, 0).merge(tb3.cell(5, 0))

h("十、整段都对（不该报任何问题）")
t("达拉特旗新鑫公司于 2026 年 11 月 2 日召开第三季度工作会，会议由张三主持，"
  "李四、王五等 12 人参加。会议审定了《2026 年文旅项目运营方案》，"
  "明确土建、安装、装饰三个分项的进度节点，并要求财务部在 11 月底前完成预算复核。")
t("Contact: zhang.san@example.com, tel 0477-1234567.")
t("详见附件 1（项目清单）与附件 2（预算表）。")

d.save(str(OUT))
print("已生成：", OUT)
