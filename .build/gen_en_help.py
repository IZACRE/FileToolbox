# -*- coding: utf-8 -*-
"""把帮助正文与版本说明的英文补进 app/i18n.js 与 .build/en_doc.json。"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
I18N = ROOT / "app" / "i18n.js"
DOC = ROOT / ".build" / "en_doc.json"

HELP = {
 # 分类
 "先看这儿": "Start here",
 "批量处理": "Batch tools",
 "加密保险柜": "Vault",
 "压缩解压": "Archives",
 "格式转换": "Convert",
 "文字识别": "Text recognition",
 "图片分组": "Page grouping",
 "拆分文件": "Split files",
 "表格互填 / 回填": "Table fill / backfill",
 "校对 / 对比": "Proofread / compare",
 "装订检测": "Binding check",
 "文件夹扫描": "Folder scan",
 "设置与维护": "Settings and upkeep",
 "出问题怎么办": "When something goes wrong",

 # 先看这儿
 "这个工具能干什么":
  "One window for the small office jobs that pile up: proofreading punctuation and typos, comparing two files, measuring the binding margin of scans, grouping full-page images by layout, batch renaming and folder creation, deleting files and table rows or columns, merging documents, filling tables both ways, converting formats and to PDF, zipping and unzipping, a password vault, folder scanning and cleanup. Close it when you are done; nothing is installed as a service and no account is needed.",
 "装在什么系统上能用":
  "Windows 7 SP1 and later all work: on Windows 7 and Server 2008 R2 use the package whose name contains win7, and use the normal package on every other Windows version. On Linux x86_64 use the .run installer, and on LoongArch64 use the .deb. The portable package runs straight after unzipping, and its settings and logs stay inside its own folder, so copying the whole folder to another machine keeps everything.",
 "文件会不会传到网上":
  "No. Proofreading, comparison, binding checks, format conversion, zipping and unzipping all run on this machine and keep working offline. The program never opens a network connection on its own and does no online update check; your files stay on this machine.",
 "生成的东西存在哪":
  "Everything goes to the folder set under Settings - Output folder, so no page asks where to save any more. Products are always new files marked with a suffix such as (proofread), (renumbered) or (merged), and the originals are never touched.",
 "怎么知道它正在干什么":
  "The Run log line at the bottom of the window shows live progress and results. Click Background at the top right for the detailed steps, including what was called at each stage; press Esc to close it. To stop halfway, use Cancel in the dialog: files already written are not rolled back.",
 "快捷键":
  "Esc closes the current dialog and F1 opens this help. In the proofreading panel Enter submits the edit, Shift+Enter adds a line break inside the box, Ctrl+Z undoes and Ctrl+Shift+Z redoes. In lists, search boxes and the rename preview, Up and Down move between entries, and a double click in the rename preview selects one whole name.",
 "文件怎么放进去":
  "Three ways: drag files or folders into the window, click Choose files or Choose folder, or paste paths into the address box, one per line. When you drop a folder, tools that accept folders take it directly; the rest tell you to pick the files inside.",
 "弄坏了怎么恢复":
  "The originals are read-only the whole time and every result is a copy, so the worst case is deleting a product and running it again. Anything you delete waits in the holding area until you confirm, and confirmed deletions go to the system recycle bin, where they can still be restored. Settings also has Cleanup, which only clears this program's own leftovers and empty folders.",

 # 批量处理
 "几份文档怎么合成一份":
  "Open Batch tools - Merge documents, drop the files in together (same type works best), drag the handle on the left of each row to set the order, pick the output format (Word, Excel, PowerPoint, PDF or text) and click Merge. The result is a new file and the inputs stay as they are.",
 "合并的顺序按什么算":
  "By default the order you added them in; drag the handle to change it, or sort by file name above the list. Files are appended from top to bottom, and the page setup of the first file (paper size, margins) usually sets the look of the whole document.",
 "不同格式能不能混着合":
  "Yes, but only what can be carried over: text and tables are appended in order, while images and complex layout follow the first file. If the layout has to stay clean, convert everything to one format first.",
 "改名模板怎么写":
  "Open Batch tools - Batch rename, add the files, then write the new name as a template with placeholders for the original name, a running number, the date and the extension. The list on the right previews every name as you type, so you can adjust the template until it looks right.",
 "顺序怎么调、单条怎么改":
  "Drag the handle on the left of a row to move it, and the numbers renumber themselves. To fix a single entry, double click its name, edit it and press Enter; Tab or Down moves straight to the next entry. The x at the end of a row drops that row from the list without touching the file.",
 "改完能撤回吗":
  "Yes. After a run, click Undo rename in the result and the last run is reversed from its log, order included. Only the last run can be undone, so try a small batch first when the files matter.",
 "拿一张表当名单改名":
  "On the rename page choose Rename from a list, load an Excel or text list, pick which column holds the new names and confirm the preview. If the number of list rows and files differ you are told, and nothing is paired by guesswork.",
 "一次建一批文件夹":
  "Open Batch tools - Create folders, pick the parent folder, then write one name per line, or one template plus a count with the number at the start, middle or end. The preview flags names that already exist and skips them when you confirm.",
 "文件、文件夹怎么删":
  "Drag them onto the holding area at the top right, or straight into the window, check the list and confirm. Deleted items go to the system recycle bin first and can be restored; Clear list in the holding area only empties the pending list and deletes nothing.",
 "文档里的表格行、列怎么删":
  "In Batch delete pick the document type and say exactly what to remove, for example Table 2, row 3 removes the row numbered 3 in the second table, or use a range to remove a block. Preview the matched rows first and confirm to write a copy; the original stays untouched. Merged cells in Word count as the rows you actually see.",

 # 加密保险柜
 "文件怎么锁进去":
  "In Vault add the files, set a password, note the recovery code it shows, and lock. The vault file can be copied anywhere and opens only with the password or the recovery code.",
 "怎么拿出来、密码忘了怎么办":
  "Select the vault, enter the password and the files come out under their original names. If both the password and the recovery code are lost the vault cannot be opened: there is no back door and nobody can recover it, so write the recovery code down somewhere else when you create the vault.",

 # 压缩解压
 "怎么压缩":
  "Drop files or folders into Archives, choose zip or 7z, and optionally set a password or a split size, then start. The product takes its name from the first file by default.",
 "怎么解压":
  "Drop the archive in and look at the list first; you can tick only the entries you want. Encrypted archives ask for the password first and never leave half-extracted files behind. Files go into a new folder next to the archive.",
 "rar 为什么只能解不能压":
  "The rar compression algorithm is not open, so the program ships an extractor only: it opens rar but cannot create it. Install WinRAR if you need to make rar files; zip and 7z need nothing extra.",

 # 格式转换
 "什么能转成什么":
  "Drop a file into Convert and the right side lists what that type can become: PDF to images, plain text, Word or spreadsheet; images to other images including iPhone HEIC; images combined into a PDF; Word, spreadsheet or slides to PDF; spreadsheet to CSV; text to Word; audio to another format. Anything not listed is not attempted.",
 "PDF 转 Word 为什么版式会变":
  "A PDF has no paragraphs or tables, only characters placed at positions on a page. The Word file rebuilds paragraphs from those positions, so fonts, line spacing and columns can shift, and a scan needs text recognition first. When the layout must stay identical, keep the PDF instead of converting.",
 "老格式和 WPS 格式怎么办":
  "Files such as .doc, .wps, .wpt, .et, .ett and .dps can be dropped in directly. On Windows the program borrows your installed WPS or Office to make a temporary copy first, and falls back to LibreOffice when neither is present. The temporary copy is deleted afterwards and the original is untouched.",

 # 文字识别
 "图片里的字怎么取出来":
  "Open Text recognition, add images or PDFs (several at a time is fine), pick the language (Chinese, English or mixed) and start. Results come back page by page and can be copied or saved as a txt file.",
 "表格能还原成表格吗":
  "Yes when the table lines are detected, rows and columns are rebuilt; where lines are faint or a cell wraps, columns can drift, so check the result before using it.",
 "识别不准怎么办":
  "Straight, clean scans are the most accurate; tilted phone photos, uneven light and very small type do worse. Straighten and raise the contrast before recognising, and proofread anything important instead of treating the output as final.",

 # 图片分组
 "按什么分组":
  "It reads layout, not text: the first page of a group (the header page) looks like a template and the following pages look like continuations. Table line positions, the weight of the heading and the overall outline are cross-checked to decide where a new group starts, which covers tables of contents, contracts, receipts and certificates, and plain runs of pages.",
 "PDF 怎么算":
  "A single-page PDF counts as one full-page image, and renaming changes that PDF's file name; split multi-page PDFs into single pages in Split files first.",
 "分错了怎么改":
  "On the result page drag a boundary, or drag a page into another group, or merge two groups. Renaming uses group name plus page order, for example 1, 1_1, 1_2, so the main name always sorts first, and numbers pad with zeros past 9.",

 # 拆分文件
 "按什么拆":
  "PDF splits by page; Word can split on page breaks, on headings or every fixed number of paragraphs; spreadsheets split by row count or by the value of a column. The preview shows where each part begins and ends before anything is written.",
 "拆出来怎么命名":
  "Names default to original name plus a number, zero padded so sorting stays right, and can include each part's heading. Parts land in a subfolder beside the original file.",

 # 表格互填 / 回填
 "互填怎么用":
  "Pick the target table and the source table; columns are matched by header name, so different wording such as Name and Employee name still lines up. Check the column mapping in the preview, then write a new file.",
 "回填怎么用":
  "Drop in a Word table that was merged (one cell spanning several rows) and it is rebuilt as a tidy spreadsheet: one record per row with merged values filled down. Several tables can be combined into one sheet with a column naming the source table.",

 # 校对 / 对比
 "校对怎么做":
  "Open Proofread / compare, put the file in the first box and leave the second empty, tick what to check (punctuation, numbering, blanks, formatting, dates and negatives, common typos, consistency) and click Start. The panel opens in a few seconds with the issues listed on the left.",
 "右边那一块怎么用":
  "Click any issue and the right side scrolls to it and highlights it; the cell in question can be edited in place. Press Enter (or click Apply) and the issue counts as handled, with the edited text shown in the right pane straight away.",
 "面板上的按钮各管什么":
  "Apply submits this edit. The x on an issue means no change needed: it is marked ignored and the panel jumps to the next one. Undo sends this issue back to unhandled, Redo brings back the one you just undid, and Reset returns the whole panel to how it looked right after proofreading, list included. Renumber makes the numbers in the table continuous, Export report writes a docx of the current list, Finish is what actually writes the file, and Collapse shrinks the panel while keeping its state, which Open stash brings back exactly.",
 "改完的字什么时候写进文件":
  "Only when you click Finish. It writes a copy marked (proofread), and edited text keeps the formatting of the paragraph it came from, including bold, italic and size. The original file is untouched. Collapsing, minimising or switching pages loses nothing.",
 "这条不想改":
  "Click the x on the issue: it is marked ignored and the panel jumps to the next one. Handled issues, whether edited or ignored, move into the collapsed bar at the top of the list instead of taking space; open the bar to look again. Ignoring only affects the report and the counts and never changes the file.",
 "撤销、恢复、还原差在哪":
  "Undo works on the current issue: it goes back to unhandled, the right pane shows the original text, the list takes it back and the view scrolls to that row. Redo reverses that and restores the issue together with its edited text. Reset starts the whole panel over: every edit and ignore is cleared and both the list and the right pane return to the state right after proofreading.",
 "序号那几条在说什么":
  "Missing means a number was skipped, Duplicate means two rows share a number, and Back to 1 means numbering restarted. A restart right after a new table, a new heading or a blank line counts as a new section and is not reported; otherwise you are asked to check whether something was left out.",
 "一键重排序号会顺哪张表":
  "Click the issue with the broken number first, then click Renumber at the top of the panel: only that issue's table is renumbered in row order. With no issue selected, every table in the file is renumbered. Only the number column changes and a new copy marked (renumbered) is written.",
 "导出报告里有什么":
  "Seven columns: number, location, type, original text, suggestion, state and after. The top of the report gives the totals for found, edited and ignored. It exports the list as you see it, filters and sort included, into a new file marked (proofreading report); the original is untouched.",
 "对比怎么用":
  "Put the original in the first box and the revised file in the second, then click Start. Differences are listed on the left and the two versions sit one above the other on the right; clicking a row scrolls both panes to the same place. Comparison only reads: no file is produced and neither original changes. Content that exists on one side only is noted as missing on the other.",
 "校对查不出来的东西":
  "It checks what rules can see: punctuation, numbering, spacing, dates, units, paired symbols, common typos and internal consistency. Whether a fact is correct, whether an argument holds and whether the tone fits are for a person to judge. If specialist terms are flagged by mistake, ignore them rather than editing them away.",

 # 装订检测
 "怎么检测":
  "In Binding check put scans, photos, whole PDFs or a folder into the input, choose the gutter size and the binding side, then start. Pages that fall short are listed on the left with a large view on the right.",
 "量的是什么":
  "The clear space from the binding edge inward to the first ink, in millimetres, compared with the standard you set. Enough is green, short is red with the difference stated, and two lines are drawn on the image: the standard and what was measured.",
 "三档页间距怎么选":
  "Small 15 mm, medium 20 mm, large 25 mm, or type your own. Match your binding: perfect binding needs more room than saddle stitching or loose leaves. Use one standard across a batch so the results stay comparable.",
 "严格和宽松差在哪":
  "Strict treats any ink inside the margin as short. Lenient passes a margin when non-white pixels stay under the percentage you set (0.5% by default), which suits sheets with punch holes, scanner noise or handwriting marks. When unsure, run strict first and look at the false alarms.",
 "为什么一次只看一边":
  "Binding only affects one edge. With left binding only the left edge is measured, so content on the right cannot fail the page, and the same holds for top or bottom. Run twice if both edges matter.",
 "结果怎么带走":
  "Export Excel writes the list you are looking at, filters and sort included, with the number, the file name and the verdict. When a whole folder was checked, the folder name heads the sheet.",

 # 文件夹扫描
 "扫描能看出什么":
  "Pick a folder and it reports the file count, total size, breakdown by type, duplicate files and empty folders, which is the quickest way to see what fills a drive or a project folder before deleting anything.",
 "会不会误删":
  "Scanning only reads and never touches a file. Deleting is done by you in the holding area after confirmation, and system roots such as the drive root are not scanned, so a slip of the hand cannot reach them.",

 # 设置与维护
 "输出位置":
  "Every product lands in the folder set under Settings - Output folder, and one click opens it. Changing it affects later products only, never the ones already written.",
 "界面语言":
  "The globe button at the top right switches between Chinese and English immediately, without a restart, and the interface and generated file names follow the language.",
 "外观":
  "Settings can follow the system light or dark mode, or fix one of them. Window size and recent folders are remembered too.",
 "清理维护":
  "It scans only the folder you choose for this program's leftover temporary files and empty folders, lists them for confirmation and sends them to the recycle bin, where they can be restored. It never touches system files and never offers a clean the whole disk button.",
 "回收站和中转站":
  "The holding area is the pending list: items wait there until you confirm the deletion. Confirmed items go to the system recycle bin and can be restored from it. Clear list only empties the pending list.",
 "环境自检":
  "Environment check in the sidebar looks at the runtime, fonts, image engine, archive tools and whether Office or WPS can be borrowed, and names whatever is missing so you can tell why a feature is unavailable.",

 # 出问题怎么办
 "双击没反应、只有白窗口":
  "Open boot.log in the program folder; the last lines usually say where it stopped. On Windows 7 and Server 2008 R2 make sure you are running the package with win7 in its name, because the normal package cannot start there. If it still will not open, send me the last twenty lines of boot.log.",
 "提示读不到磁盘路径":
  "That means you are looking at a browser window rather than the app window. Browsers are not allowed to read local paths, so drag files into the app window or use the Choose files button.",
 "一批文件跑到一半失败":
  "Read the first red line in the run log. The usual cause is a file still open in Word or Excel, so close it and run again; the next most common is a drive or network share dropping out, so copy the files locally first.",
 "很慢":
  "Proofreading and binding checks are multi-threaded and a few hundred pages usually take seconds. If it is slow, check whether the files sit on a network drive and how large the scans are: 600 dpi colour scans take several times longer than 200 dpi ones, so shrink the images first if needed.",
 "提示 No module named 'docx'":
  "That package predates 2.3 and lacks the Word library. Install 2.3 or later; you do not need Python or Office.",
 "界面变成了英文 / 想换回来":
  "Use the globe button at the top right; the change takes effect at once. In English the generated file names are English too, which helps when sending them to others.",
}

PREFIX = {
 "新增：": "Added: ",
 "修改：": "Changed: ",
 "优化：": "Improved: ",
 "修复：": "Fixed: ",
 "起点：": "First release: ",
 "批量处理：": "Batch tools: ",
 "加密保险柜：": "Vault: ",
 "压缩解压：": "Archives: ",
 "格式转换 / 图片处理：": "Convert / images: ",
 "合并 / 拆分：": "Merge and split: ",
 "表格互填 / 回填：": "Table fill and backfill: ",
 "校对 / 对比：": "Proofread and compare: ",
 "装订检测 / 图片分组：": "Binding check and page grouping: ",
 "文件夹扫描：": "Folder scan: ",
 "设置：": "Settings: ",
 "Windows：": "Windows: ",
 "Linux：": "Linux: ",
 "不联网：": "Offline: ",
 "7-Zip / Bandizip：": "7-Zip / Bandizip: ",
 "WinRAR：": "WinRAR: ",
 "有哪些功能": "What it does",
 "运行环境": "System requirements",
 "能接上的配件": "Optional companions",
}

BODY = {
 "装订检测——页间距 15 / 20 / 25 mm 三档或自己填，装订方向左右上下，严格与宽松两种判定，结果能导出 Excel。":
  "Binding check, with a gutter of 15, 20 or 25 mm or your own value, a binding side of left, right, top or bottom, strict and lenient verdicts, and results exportable to Excel.",
 "校对结果导出报告——按当前清单出一份七列 docx，原件不动。":
  "Export the proofreading report: a seven-column docx built from the current list, with the original left untouched.",
 "校对面板撤销与恢复——还原回到刚校对完的样子，撤销旁加右箭头配对使用，撤销后滚回那一条。":
  "Undo and redo in the proofreading panel, plus Reset back to the state right after proofreading; undo now scrolls back to the issue it touched.",
 "校对和对比只留「（已校对）」副本，不再往文件夹里丢报告和标注版。":
  "Proofreading and comparison now leave only the (proofread) copy and no longer drop reports or highlighted versions into the folder.",
 "一键重排序号只顺当前预览的那张表，多张表时跟着点中的那一条走。":
  "Renumber works on the table currently in view, and follows the issue you selected when a file holds several tables.",
 "校对面板高度跟着内容走，改字框一句话就只有一行高。":
  "The proofreading panel sizes itself to its content, so a one-line edit box stays one line high.",
 "图片分组能吃文件夹，地址框与其它页面一致。":
  "Page grouping accepts folders, with the same address box as every other page.",
 "图片分组续页后缀改成下划线并补零，改名后顺序不再打乱。":
  "Continuation pages in page grouping use an underscore and zero padding, so renamed files keep their order.",
 "改完右栏立刻显示改后文字；忽略与改完都收进折叠条，并自动跳到下一条。":
  "The right pane shows the edited text at once, and both edited and ignored issues fold into the bar while the panel jumps to the next one.",
 "一键重排认错表、两张表紧挨时表号算成一张、右栏停在上一处。":
  "Renumber picking the wrong table, two adjacent tables counted as one, and the right pane staying on the previous issue.",
 "更多格式变体——.dotx、.dotm、.docm、.wps、.wpt、.rtf、.odt、.xltx、.xlsm、.et、.ett、.ods、.pps、.dps 都能直接拖进来。":
  "More format variants: .dotx, .dotm, .docm, .wps, .wpt, .rtf, .odt, .xltx, .xlsm, .et, .ett, .ods, .pps and .dps can be dropped in directly.",
 "格式转换收成一个入口——PDF、图片、Word、表格、PPT、文本之间按类型列出能转成什么。":
  "One entry for conversion that lists, per file type, what it can become among PDF, images, Word, spreadsheets, slides and text.",
 "校对结果左右对照窗口——点哪条跳哪条，不用再去 Word 里数行。":
  "A side-by-side proofreading window: click an issue and it jumps there, so you never count lines in Word again.",
 "校对定位改成「第 3 段 · 段首几个字」这种说法，复制去搜也找得到。":
  "Locations read as paragraph 3, first few words, so the quoted text can be searched directly.",
 "图片分组识别改成表格线、标题墨迹、整幅轮廓三条线索互相印证。":
  "Page grouping now cross-checks table lines, heading ink and the overall outline before splitting.",
 "一张坏图拖垮整批、Excel 合并的两行表头与合计行、部分机器图片引擎缺失。":
  "One unreadable image sinking a whole batch, two-row headers and total rows in Excel merges, and a missing image engine on some machines.",
 "窗口自己管——顶部拖动条与最小化 / 最大化 / 关闭，四边能拉大小，最小化后留一个圆气泡回窗。":
  "The window manages itself: a drag bar with minimise, maximise and close, edges that resize, and a round bubble to bring it back after minimising.",
 "侧栏「最小化 · 退出」确认卡片。":
  "A minimise and exit confirmation card in the sidebar.",
 "勾选框、弹窗、抽屉、深色模式与滚动条统一收拾了一遍。":
  "Check boxes, dialogs, drawers, dark mode and scrollbars were tidied into one look.",
 "中转站——文件与文件夹确认后才删，能进系统回收站还原。":
  "A holding area: files and folders are deleted only after confirmation and go to the system recycle bin.",
 "文档内批量删除表格行 / 列、表格回填、外接校对引擎、清理维护、最近文件夹。":
  "Deleting table rows and columns in documents, table backfill, external proofreading engines, cleanup and recent folders.",
 "互填与回填拆成两个功能；校对勾选收成基础格式与一致性两类。":
  "Fill and backfill split into two tools, and proofreading checks grouped into basic formatting and consistency.",
 "左侧菜单平铺，按钮合并成「开始校对/对比」。":
  "A flat sidebar and one Start button for both proofreading and comparison.",
 "校对补上日期与异常负数检查。":
  "Checks for impossible dates and unexpected negative numbers.",
 "老浏览器兼容显示页。":
  "A compatibility page for older browsers.",
 "Word 标注直接上色，不写修订标记。":
  "Word highlights are painted directly instead of being written as revision marks.",
 "保险柜压缩后解不开、只挪位置的段落被整段标删、多文件路径被粘成一个。":
  "Vaults that would not open after compression, moved-only paragraphs marked as deleted, and several paths pasted as one.",
 "英文界面与英文产物文件名、Win7 / Server 2008 R2 可用、Linux 自带运行时。":
  "An English interface with English product names, support for Windows 7 and Server 2008 R2, and a bundled Linux runtime.",
 "图片转文字还原表格、智能拆分认标题、文本编码自动判断。":
  "Text recognition rebuilding tables, smart splitting on headings, and automatic text encoding detection.",
 "对比出标注版并精确到字符，Word 写成修订，PDF 在原页面画框。":
  "Comparison produces a highlighted copy down to the character, written as revisions in Word and boxes on the original PDF pages.",
 "解压预览、加密包先问密码、产物抽屉分开「打开文件」与「打开文件夹」。":
  "Archive previews, a password prompt before encrypted archives open, and separate Open file and Open folder actions.",
 "拆分只拆第一份、7z 界面假死、保险柜恢复码失效。":
  "Splitting only the first file, the 7z interface freezing, and vault recovery codes that stopped working.",
 "文件对比、关窗先问一句。":
  "File comparison, and a confirmation before closing the window.",
 "文件夹扫描清单带末尾序号，文本拖进来就报编码。":
  "Folder scan lists end with a running number, and dropped text files report their encoding.",
 "批量改名、合并文档、批量建文件夹、压缩解压、图片转文字、导出文件清单。":
  "Batch rename, document merge, folder creation, archives, image-to-text and file list export.",
 "合并文档、批量改名、批量建文件夹、批量删除。":
  "Merge documents, batch rename, create folders, batch delete.",
 "一堆文件锁成一个柜子，密码丢了用恢复码开。":
  "Lock a pile of files into one vault and open it with the recovery code if the password is lost.",
 "打 zip / 7z，解 zip / 7z / rar，加密的会问密码。":
  "Create zip and 7z, open zip, 7z and rar, and ask for the password when one is set.",
 "文档转 PDF、图片转格式与压体积、音乐换格式、图片转文字。":
  "Documents to PDF, image format and size changes, audio conversion, and images to text.",
 "PDF 合并走「批量处理 → 合并文档」，拆 PDF 和 Office 走「拆分文件」。":
  "PDF merge lives under Batch tools - Merge documents; splitting PDF and Office files lives under Split files.",
 "Word 与 Excel 按表头互填，合并表还原成规整 Excel。":
  "Fill Word and Excel tables by header, and rebuild merged tables as tidy spreadsheets.",
 "错别字、标点、序号、日期、格式、易错词逐条改，两个文件逐条比差异。":
  "Typos, punctuation, numbering, dates, formatting and common mistakes fixed issue by issue, and two files compared line by line.",
 "扫描件量装订留白，整页图按版式分组改名。":
  "Measure the binding margin of scans, and group full-page images by layout before renaming.",
 "看清一个文件夹被什么占着。":
  "See what is filling a folder.",
 "外观、输出位置、语言、能借用的软件，自检和清理维护都在这里。":
  "Appearance, output folder, language, borrowable software, environment checks and cleanup all live here.",
 "Win7 SP1 及以上都能用。Win7 和 Server 2008 R2 请用文件名带 win7 的包，其余版本用普通包。":
  "Windows 7 SP1 and later. Use the package with win7 in its name on Windows 7 and Server 2008 R2, and the normal package everywhere else.",
 "x86_64 用 .run 安装包，龙芯 LoongArch64 用 .deb 安装包。":
  "The .run installer for x86_64 and the .deb for LoongArch64.",
 "全部在本机跑，断网照常用；只有你主动点检查更新时才联网。":
  "Everything runs locally and works offline; the network is used only when you click Check for updates.",
 "解压，打 7z。": "Extraction and 7z creation.",
 "解压，打 rar。": "Extraction and rar creation.",
 "不会。校对、对比、装订检测、格式转换、压缩解压全在这台电脑上算，断网也一样用。程序不会主动连接互联网，也不做联网的更新检查，文件不出这台电脑。":
  "No. Proofreading, comparison, binding checks, format conversion, zipping and unzipping all run on this machine and keep working offline. The program never opens a network connection on its own and does no online update check; your files stay on this machine.",
 "点左边任意一条，右边就滚到那一处并标黄，出错的那一格可以直接改字。改完按回车（或点「修改」）这条就算处理了，右栏立刻显示改后的文字。一个字都没动就按回车，按「忽略」记，收进折叠条、接着看下一条；走到最后一条就停住，不会绕回第一条。":
  "Click any issue and the right side scrolls to it and highlights it; the cell in question can be edited in place. Press Enter (or click Edit) and the issue counts as handled, with the edited text shown at once. Pressing Enter without changing anything counts as ignored, folded away and on to the next; at the last issue it stops there instead of jumping back to the first.",
}


def add_to_dict(table: dict) -> None:
    s = I18N.read_text(encoding="utf-8")
    start = s.index("var D = {") + len("var D = ")
    depth = 0
    for j in range(start, len(s)):
        if s[j] == "{":
            depth += 1
        elif s[j] == "}":
            depth -= 1
            if depth == 0:
                end = j + 1
                break
    d = json.loads(s[start:end])
    added = 0
    for k, v in table.items():
        if d.get(k) != v:
            d[k] = v
            added += 1
    body = json.dumps(d, ensure_ascii=False, indent=1)
    I18N.write_text(s[:start] + body + s[end:], encoding="utf-8")
    print(f"i18n 新增/更新 {added} 条，共 {len(d)} 条")


def main() -> None:
    add_to_dict(HELP)
    add_to_dict(BODY)   # 正文整句也进词典：界面上出现的中文句子要能整句对上英文
    doc = json.loads(DOC.read_text(encoding="utf-8"))
    doc.update(PREFIX)
    doc.update(BODY)
    DOC.write_text(json.dumps(doc, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"en_doc 共 {len(doc)} 条")


if __name__ == "__main__":
    main()
