/* FileToolbox UI language pack — 中文 / English
   只换看得见的字，不动任何逻辑。未收录的条目原样保留中文。 */
(function () {
  var D = {
  "智能拆分：有目录书签就用书签（作者标的，分到哪页就是哪页）；没书签就看每页最开头有没有「第一章」「一、」「附件1」「北漠篇《水光之断》」这类标题。拆之前会把认出来的断开点列出来。想按页数均分或只抽几页，选最后那个「老办法」。": "Smart splitting: uses the PDF outline when there is one (breaks land exactly where the author put them); otherwise it checks the top of each page for headings like Chapter 1, numbered sections, Attachment 1, or a named part such as \"Beimo: The Break of Light\". The break points it finds are listed before anything is written. To split evenly by page count or pick only some pages, choose the last option, the old way.",
  "智能识别会找：大号字标题、第一卷/第二章、北漠篇《水光之断》这类篇名、附件1、页码重新从 1 开始、反复出现的同结构表格表头。": "Smart detection looks for: large-type headings; Volume 1 or Chapter 2; a named part such as \"Beimo: The Break of Light\"; Attachment 1; page numbers restarting from 1; and header rows that repeat with the same structure.",
  "没探测到对应的压缩软件，这次只提供 zip": "No matching archiver was found, so only zip is offered this time",
  "没探测到这台机器装了什么压缩软件，这次只提供 zip（内置，不依赖任何软件）。": "No archiving tool was detected on this machine, so only zip is offered this time (built in, needs nothing installed).",
  "空文件，里面没有内容要转。": "Empty file, nothing to convert.",
  "（按内容判定，不是靠猜探测器）": " (judged from the content, not guessed by a detector)",
  "：浏览器读不到磁盘路径。点「添加文件」，或者拖到「FileToolbox 投递口」小窗": ": the browser cannot read disk paths. Use Add files, or drop them on the FileToolbox drop window",
  "这里不支持把东西拖进来，用按钮选，或者拖到「FileToolbox 投递口」小窗": "Dragging in is not supported here. Use the buttons, or drop files on the FileToolbox drop window",
  "当前在浏览器窗口里运行，功能与内嵌窗口一致；要拖文件，拖到「FileToolbox 投递口」小窗即可。": "Running in a browser window. Everything works the same as the built-in window. To drag files in, drop them on the small FileToolbox drop window.",
  "这个系统没有可用的文字识别组件，所以没有「图片转文字」这一页": "No OCR component on this system, so the Image-to-text page is not shown",
    "[错误] 这一份没拆成：": "[Error] this one could not be split: ",
"用在:": "Used in: ",
  "用在：": "Used in: ",
  "展开": "Expand",
  "收起": "Collapse",
  "屏幕": "Screen",
  "视口": "Viewport",
  "缩放比": "Zoom",
  "改名": "Rename",
  "建文件夹": "New folders",
  "音视频": "Audio / video",
  "文档转": "Document to",
  "表1": "Sheet1",
  "目录扫描报告": "Directory scan report",
  "扫描": "Scan",
  "最近用过": "Recent",
  "全部功能": "All tools",
  "批量处理": "Batch",
  "加密保险柜": "Vault",
  "压缩解压": "Archives",
  "格式转换": "Convert",
  "图片处理": "Images",
  "文字识别": "OCR",
  "更多": "More",
  "拆分": "Split",
  "表格互填": "Table fill",
  "文本编码": "Encoding",
  "文件对比": "Compare",
  "文件夹扫描": "Scan",
  "设置": "Settings",
  "就绪": "Ready",
  "后台": "Console",
  "合并文档": "Merge",
  "批量改名": "Rename",
  "批量建文件夹": "New folders",
  "要合的文件": "Files to merge",
  "添加文件": "Add files",
  "清空": "Clear",
  "把要合的文件加进来，按住上下拖可以调顺序": "Add files to merge; drag to reorder",
  "存成": "Save as",
  "另存为": "Save as",
  "合并": "Merge",
  "按列表顺序接起来，原文件不动": "Joined in list order; originals untouched",
  "文件夹，或者直接拖几个文件进来": "A folder, or just drop files in",
  "选文件夹": "Choose folder",
  "选文件": "Choose files",
  "改文件夹自己的名字": "Rename the folders themselves",
  "名字": "Name",
  "起始": "Start",
  "位数": "Digits",
  "序号写法": "Number style",
  "一 二 三": "i ii iii",
  "壹 贰 叁": "I II III",
  "选表格": "Choose sheet",
  "从哪开始": "Start at",
  "到哪结束": "End at",
  "预览": "Preview",
  "全选": "Select all",
  "排序": "Sort",
  "按名字": "By name",
  "按修改时间": "By modified",
  "按大小": "By size",
  "拖的顺序": "Drop order",
  "把这一条从这批里去掉（不会删磁盘上的文件）": "Remove this row from the batch (the file on disk is left alone)",
  "按住左边的 ⋮⋮ 拖动换顺序；右边的 × 是把这条去掉": "Drag ⋮⋮ on the left to reorder; × on the right removes the row",
  "这一行只收表格（.xlsx / .xls / .csv）——其它文件丢到别处才是改名": "This row only takes a spreadsheet (.xlsx / .xls / .csv); drop other files elsewhere to rename them",
  "改选中的": "Rename selected",
  "选个文件夹，这里会一行一行列出改完的样子；按住左边的 ⋮⋮ 能拖着换顺序": "Pick a folder and every result is listed here. Drag ⋮⋮ to reorder.",
  "建在哪": "Create in",
  "选择": "Choose",
  "建几个": "How many",
  "序号放哪": "Number position",
  "名字后面：现场照片1": "After name: photo1",
  "名字加下划线：现场照片_1": "Underscore: photo_1",
  "序号夹中间：现场照片_1_终稿": "In middle: photo_1_final",
  "序号夹中间：第1卷_现场照片": "In middle: vol1_photo",
  "序号在前：1_现场照片": "Before: 1_photo",
  "只要序号：第1卷": "Number only: vol1",
  "只要序号：卷1号": "Number only: vol1",
  "自定义模板…": "Custom template…",
  "会建成 现场照片1、现场照片2……": "Will create photo1, photo2, …",
  "开始建": "Create",
  "按名单建": "From a list",
  "表格第一列当文件夹名，一行一个": "First column of the sheet, one per row",
  "左边（原稿）": "Left (original)",
  "右边（改后的）": "Right (revised)",
  "开始对比": "Compare",
  "不预览，直接出一份差异报告": "No preview — writes a diff report",
  "Word 报「第几行」，Excel 报「Sheet!单元格」（如 明细!A1），PDF 报「第几页第几行」，文本报行号；每处都写清原来是什么、现在是什么，报告里左红右绿。PDF 的页眉页脚（含页码）会自动跳过，不然每页都会报一条假差异。报告落在左边文件旁边。": "Word reports line numbers, Excel reports Sheet!Cell (e.g. Sheet1!A1), PDF reports page and line, text reports line numbers. Every change shows the old and new value, red on the left, green on the right. PDF headers, footers and page numbers are skipped automatically, otherwise every page would show up as a false difference. The report is written beside the left file.",
  "要看哪个文件夹": "Folder to scan",
  "开始扫描": "Scan",
  "只读，不会动你的文件": "Read-only. Nothing is changed.",
  "导出文件清单": "Export file list",
  "带上校验值（能证明文件没被改过，慢一点）": "Include checksums (proves nothing changed; slower)",
  "清单是一张 CSV：相对路径、大小、修改时间。存到扫描目录旁边，可以直接用 Excel 打开。": "The list is a CSV: relative path, size, modified time. Saved next to the scanned folder, opens straight in Excel.",
  "扫完这里会按大小列出占地方的文件夹": "After scanning, the biggest folders are listed here",
  "明细": "Details",
  "打开文件位置": "Show in folder",
  "复制全文": "Copy all",
  "解压": "Extract",
  "打包压缩": "Create archive",
  "压缩包": "Archive",
  "解到压缩包旁边的同名文件夹。有密码的会弹一次问密码，没有就直接解。": "Extracts to a folder beside the archive. Password-protected ones ask once.",
  "解完保留压缩包": "Keep the archive",
  "开始解压": "Extract",
  "先看看里面有什么": "Show contents first",
  "要打包的文件夹或文件": "Folders or files to pack",
  "格式": "Format",
  "密码": "Password",
  "7z 用本机的 7-Zip 或 Bandizip，rar 只有 WinRAR 能打；都没有就只能打 zip（zip 不依赖任何软件）。": "7z needs 7-Zip or Bandizip on this machine. rar can only be created by WinRAR. With neither, only zip works (zip needs nothing).",
  "重新检测": "Recheck",
  "开始打包": "Pack",
  "转格式 / 改尺寸": "Convert / resize",
  "图片": "Images",
  "添加图片": "Add images",
  "添加文件夹": "Add folder",
  "把图片或整个文件夹加进来，结果另存到旁边，不动原图。": "Drop images or a whole folder. Results are saved beside the originals; originals untouched.",
  "转成": "Convert to",
  "最长边像素": "Longest side (px)",
  "质量": "Quality",
  "开始处理": "Convert",
  "转好的放在原文件夹旁边的「转为…」里，不动原图": "Output goes to a converted folder beside the originals",
  "出成什么": "Output as",
  "一段文字（好复制、好改）": "Plain text (easy to copy and edit)",
  "一张表格（按字的位置还原行列，存成 Excel）": "A table (rebuild rows and columns from where the words sit, saved as Excel)",
  "表格是照字的位置摆的：同一横排的落一行，左边对得齐的落一列。没有框线的扫描件也能还原，但斜着扫歪了会错位。": "The table is rebuilt from where the words actually sit: words on one horizontal line become a row, words whose left edges line up become a column. Scans without printed grid lines work too, but a crooked scan will shift cells.",
  "要识别的东西": "What to read",
  "图片（扫描件、截图、拍的照）和 PDF 都行，直接拖进来也可以。PDF 有文字层的直接抽字，扫描件按页认。原文件不动。": "Images (scans, screenshots, photos) and PDFs. Dropping them straight in works. PDFs with a text layer are read directly; scans are recognized page by page. Originals untouched.",
  "结果存一份到哪（可留空）": "Save a copy to (optional)",
  "开始识别": "Recognize",
  "识别出来的文字": "Recognized text",
  "复制": "Copy",
  "锁起来": "Lock",
  "打开柜子": "Open vault",
  "要锁的文件或文件夹": "Files or folder to lock",
  "存成哪个柜子": "Vault name",
  "恢复码": "Recovery code",
  "密码忘了就靠它开柜子。存到手机里或者写纸上，别和柜子放同一个地方。": "This is the only way back in if the password is lost. Keep it on your phone or on paper, not next to the vault.",
  "加密完把原件删掉": "Delete originals after locking",
  "开始加密": "Lock",
  "柜子文件": "Vault file",
  "解到哪": "Extract to",
  "解锁解出": "Unlock",
  "音乐 / 视频": "Audio / video",
  "文档转 PDF": "Document to PDF",
  "要转的文件": "Files to convert",
  "把歌或视频拖进来": "Drop audio or video here",
  "音频换格式、视频压成 MP4、换个壳": "Audio format change, video to MP4, remux",
  "转成什么": "Convert to",
  "MKV 原画质": "MKV, lossless",
  "GIF 动图": "Animated GIF",
  "最通用，手机车机都认": "Most compatible; phones and car units read it",
  "放到哪": "Output to",
  "画质": "Quality",
  "开始转": "Convert",
  "转好的放在原文件旁边，不动原文件": "Output lands next to the originals",
  "把要转的文件或整个文件夹加进来。": "Add files or a whole folder.",
  "开始转换": "Convert",
  "排版靠这台机器上的 WPS / Office / LibreOffice 来转 —— 本工具不自己解析 Office，一个都没装就转不了": "Layout conversion uses WPS / Office / LibreOffice on this machine. This tool does not parse Office itself; with none installed it cannot convert.",
  "要拆的 PDF": "PDF to split",
  "只抽这些页": "Only these pages",
  "每 N 页一份": "One file per N pages",
  "加密的 PDF 不用先填密码，开始拆的时候会自己弹出来问。": "Encrypted PDFs ask for a password when you start, not here.",
  "拆到哪个文件夹": "Split into",
  "开始拆": "Split",
  "要拆的 Word": "Word to split",
  "怎么拆": "Split by",
  "智能识别：按标题、卷号、附件抬头、页码重编": "Auto: headings, volume numbers, appendix titles, page renumbering",
  "按页码：在这几页之后断开": "By page: break after these pages",
  "按标记：我自己留了一行字": "By marker: a line I left in the text",
  "在这几页之后断（不填＝每页拆一份）": "Break after these pages (empty = one file per page)",
  "标记那行字": "The marker line",
  "智能识别会找：大号字标题、第一卷/第二章、附件1、页码重新从 1 开始、反复出现的同结构表格表头。": "Auto detection looks for large headings, Volume 1 / Chapter 2, Appendix 1, page numbers restarting at 1, and repeating table headers.",
  "要拆的表格": "Spreadsheet to split",
  "按某一列的值：一个值一份": "By a column value: one file per value",
  "按每 N 行一份": "Every N rows",
  "按工作表：一张表一份": "By worksheet",
  "按哪一列": "Which column",
  "每多少行一份": "Rows per file",
  "表头几行": "Header rows",
  "按列拆最常用：部门台账、按月份流水，一个值出一个文件，表头每份都带着。": "Splitting by column is the common case: one file per department or per month, header repeated in each.",
  "源文件": "Source",
  "填进哪个 Excel 模板": "Target Excel template",
  "表头对应": "Header mapping",
  "输出到": "Output to",
  "源文件填 Word 就填进 Excel，填 Excel 就填进 Word 表格——方向看文件本身，不用选。": "A Word source fills Excel; an Excel source fills a Word table. Direction is read from the file, nothing to choose.",
  "对照一下": "Auto-match",
  "点左边一列，再点右边一列": "Click a left column, then a right column",
  "复制对应关系": "Copy mapping",
  "重来": "Reset",
  "Word 字段": "Word fields",
  "Excel 表头": "Excel headers",
  "点中的两列同色，配好的逐条列在下面；上面「表头对应」里你手写过的内容不会被覆盖。": "The two selected columns share a colour and each pair is listed below. Anything typed in Header mapping is kept.",
  "文本文件": "Text files",
  "把文本文件拖进来，先告诉你它是啥编码": "Drop text files and the encoding is detected for you",
  "UTF-8 带 BOM（Excel 双击不乱码）": "UTF-8 with BOM (opens clean in Excel)",
  "UTF-8 无 BOM（程序、网页）": "UTF-8 without BOM (code, web)",
  "GB18030（GBK 的超集，字最全）": "GB18030 (superset of GBK, most complete)",
  "GBK（老版 Windows 简体）": "GBK (legacy Simplified Chinese Windows)",
  "BIG5（港澳台繁体 · 简体字会丢）": "BIG5 (Traditional; Simplified characters are lost)",
  "Windows-1252（西欧）": "Windows-1252 (Western European)",
  "换行": "Line endings",
  "LF（类 Unix）": "LF (Unix)",
  "拖进来就把编码报给你了，不用点。下面这个按钮才动文件：按你选的编码写回去，原件先备份成 .bak。": "Dropping files reports the encoding, no click needed. Only the button below touches files: it rewrites in the chosen encoding and backs the original up as .bak.",
  "写回文件": "Write back",
  "外观": "Appearance",
  "模式": "Mode",
  "浅色": "Light",
  "暗色": "Dark",
  "主题颜色": "Accent colour",
  "导出文件夹": "Export folder",
  "转换、拆分这些有输出框的，会先填这里，临时还能改。": "Pre-fills the output boxes on the convert and split pages; still editable per run.",
  "本机已有的加速引擎": "Engines found on this machine",
  "运行环境": "Runtime",
  "开始自检": "Run check",
  "点「开始自检」，结果就列在这块里": "Press Run check; results appear here",
  "硬件与系统": "Hardware",
  "读取配置": "Read specs",
  "点「读取配置」，结果就列在这块里": "Press Read specs; results appear here",
  "磁盘速度": "Disk speed",
  "磁盘测速": "Disk test",
  "点上面哪块盘，就直接测哪块，结果出在下面。会写 256 MB 临时文件，测完立刻删；C 盘根目录不让写，会自动换到 C 盘上的用户目录，测的还是这块盘。": "Click a drive above to test it; results appear below. It writes a 256 MB temp file and deletes it right after. If the drive root is not writable it falls back to your user folder on the same drive.",
  "点一块盘，顺序写、顺序读、随机读就列在这块里": "Pick a drive; sequential write, sequential read and random read appear here",
  "运行记录": "Activity log",
  "后台运行": "Console",
  "空闲": "Idle",
  "正在跑": "Running",
  "常用命令": "Common commands",
  "这里看到的是真正在跑的那条命令和它的原话。界面只是外面这层皮。": "You are seeing the real command being run and its raw output. The UI is just the skin.",
  "松手就行": "Just drop it",
  "拖到哪个功能就用哪个，类型自己认": "Drop onto a tool; file types are detected",
  "搞定": "Done",
  "打开所在位置": "Show in folder",
  "知道了": "Got it",
  "包里有什么": "In this archive",
  "全不选": "Select none",
  "平铺出来（不多套一层文件夹）": "Flatten (no extra folder)",
  "先不解": "Not now",
  "解出来": "Extract",
  "选一个文件夹": "Choose a folder",
  "上一级": "Up",
  "取消": "Cancel",
  "就选这个": "Use this folder",
  "FileToolbox 说明": "About FileToolbox",
  "作者：ZACRE": "By ZACRE",
  "优化意见或寻求帮助：": "Feedback or help:",
  "双击就用，关掉窗口就结束。": "Double-click to run; closing the window ends it.",
  "点开看说明": "Click for release notes",
  "看它背后在干什么（Esc 关掉）": "Watch what it is doing (Esc to close)",
  "留空自动命名": "Empty = auto name",
  "要改名的文件夹": "Folder to rename",
  "勾上就改这些文件夹自己的名字，不往里走": "Rename the folders themselves, not their contents",
  "留空就用原来的名字": "Empty keeps the original name",
  "序号能放中间，例：第{n}卷": "Number can sit mid-name, e.g. vol{n}",
  "原来的名字（不带后缀）": "Original name (no extension)",
  "按起始/位数/序号写法生成": "Generated from start / digits / style",
  "修改日期，20261203": "Modified date, e.g. 20261203",
  "原来的后缀，.jpg": "Original extension, .jpg",
  "所在文件夹名": "Parent folder name",
  "也可以把 Excel 拖到这一行：拖了就按表里的名字改": "You can drop the Excel here; names then come from the sheet",
  "上级文件夹": "Parent folder",
  "例如：现场照片": "e.g. site photo",
  "文件夹名": "Folder name",
  "按位数/序号写法生成": "Generated from digits / style",
  "把 Excel / CSV 拖到这里，用第一列的名字建": "Drop an Excel / CSV here; the first column becomes folder names",
  "Word / Excel / PDF / 文本，点右边选": "Word / Excel / PDF / text — pick on the right",
  "Word / Excel / PDF / 文本": "Word / Excel / PDF / text",
  "跟左边得是同一种文件": "Must be the same type as the left one",
  "点右边选一个，或者直接把路径粘进来": "Pick on the right, or paste a path",
  "压缩包拖进来，一行一个：zip / 7z / rar / tar / iso / 分卷都认": "Drop archives, one per line: zip / 7z / rar / tar / iso / split volumes",
  "要打包的文件夹或文件，一行一个": "Folders or files to pack, one per line",
  "不填就是不设密码": "Empty means no password",
  "留空就只在页面上看，不落地": "Empty keeps the result on screen only",
  "识别完字会出现在这里": "Recognized text appears here",
  "一个文件夹，整棵目录一起锁": "A folder; the whole tree is locked",
  "留空就放在旁边，同名 .fvault": "Empty puts a .fvault beside it",
  "输入密码，忘了就打不开": "Enter the password; forget it and it stays locked",
  ".fvault 文件": ".fvault file",
  "可留空": "Optional",
  "默认放原文件旁边": "Defaults to beside the original",
  "一个 PDF": "A PDF",
  "一个 .docx": "A .docx",
  "3,7,34；留空就每页一份": "3,7,34; empty = one file per page",
  "留空就放原文件旁边的「xxx_拆分」": "Empty creates xxx_split beside the original",
  "一个 .xlsx": "A .xlsx",
  ".docx 或 .xlsx": ".docx or .xlsx",
  "已有的 xlsx 模板": "An existing .xlsx template",
  "号码=序号,联系人=责任人": "id=number,name=owner",
  "青": "Teal",
  "蓝": "Blue",
  "紫": "Purple",
  "橙": "Orange",
  "红": "Red",
  "不填就默认放原文件旁边": "Empty defaults to beside the original",
  "关掉（Esc）": "Close (Esc)",
  "敲命令，回车就跑（不知道敲啥，点右上「常用命令」）": "Type a command, Enter to run (unsure? click Common commands)",
  "按名字筛，比如 照片 / .pdf": "Filter by name, e.g. photo / .pdf",
  "粘个路径，回车直接跳过去": "Paste a path, Enter to jump",
  "在列表里筛：敲几个字，文件夹和文件一起过滤": "Filter the list: folders and files together",
  "合并文档、批量改名、批量建文件夹。": "Merge documents, rename in bulk, create folders.",
  "把东西锁成一个文件，输密码或者恢复码都能开。": "Locks things into one file; open with the password or the recovery code.",
  "选好规则，改之前先给你看一遍。": "Set the rule; every result is shown before anything changes.",
  "打包和解压，zip / 7z / rar 都行。": "Pack and unpack: zip / 7z / rar.",
  "转格式、缩尺寸、压体积，批量来。": "Convert, resize, shrink — in bulk.",
  "图片和 PDF 都能认成文字，认出来直接改、直接复制。": "Images and PDFs to text; edit or copy the result.",
  "音乐换格式：flac、wav、mp3、ogg 互相转。": "Audio formats: flac, wav, mp3, ogg.",
  "一行一个，序号可以自动展开。": "One per line; ranges expand automatically.",
  "两份 Word / Excel / PDF / 文本，差在哪儿，一行一行告诉你。": "Two Word / Excel / PDF / text files, diffed line by line.",
  "看清一个文件夹到底被什么占着。": "See what is actually taking up space.",
  "一个 PDF 拆成多个，按页、按份数都行。": "Split a PDF by pages or by count.",
  "Word 表格和 Excel 按表头对应互相填。": "Fill Word tables and Excel sheets by matching headers.",
  "看看文件是什么编码，要不要转成不乱码的。": "Check a file's encoding and convert it to something that reads clean.",
  "外观、插件、导出位置，都在这儿。": "Appearance, engines, export folder — all here.",
  "合并 / 改名 / 建文件夹": "Merge / rename / folders",
  "音视频、文档转 PDF": "Audio, video, PDF",
  "转格式 / 缩尺寸 / 压体积": "Format / resize / shrink",
  "锁成一个文件": "Lock into one file",
  "拆 PDF / Word / Excel": "Split PDF / Word / Excel",
  "Word 和 Excel 互填": "Word and Excel fill",
  "查编码、转编码": "Check and change encoding",
  "看谁占着空间": "See what takes space",
  "外观和导出位置": "Looks and output folder",
  "文字识别（图片转文字）": "OCR (image to text)",
  "内置": "built-in",
  "多压出 7z / xz / tar 这些格式（内置只能出 zip），加密时连文件名一起锁；解压走它自己的多线程引擎，大包比内置快 2–4 倍，也能解开 zip 压不动的坏包。": "Packs 7z / xz / tar on top of zip, encrypts file names too, and unpacks with a multi-threaded engine that is 2-4x faster on big archives.",
  "解开 rar / alz / egg 这些内置解不了的包；它的解压内核比内置 zip 快，大包明显。": "Opens rar / alz / egg that the built-in engine cannot; noticeably faster on large archives.",
  "打 rar、解 rar —— 这件事内置完全做不到，装了才有这个能力。": "Creates and opens rar — something the built-in engine simply cannot do.",
  "多认 PSD / TGA / DDS / ICO / EXR / HDR / PPM 这些内置打不开的图，也能转成它们；批量转图交给它的多线程引擎，几百张比内置快一截，还会按照片方向自动摆正。": "Reads and writes PSD / TGA / DDS / ICO / EXR / HDR / PPM, converts hundreds of images in parallel and auto-rotates photos by their EXIF orientation.",
  "填个名字，比如「现场照片」": "Give it a name, e.g. site photo",
  "哪都能播，压得最狠": "Plays everywhere, smallest size",
  "只换壳，原画质不重编码": "Remux only, no re-encode",
  "老设备、老播放器都认": "Old players and devices read it",
  "苹果和剪辑软件用": "For Apple and editing tools",
  "老网站、老播放器": "Old sites and players",
  "Windows 老播放器": "Legacy Windows players",
  "电视和剪辑中转": "For TV and editing intermediates",
  "无声动图，发聊天用": "Silent animation for chat",
  "只留声音，苹果爱用": "Audio only, Apple-friendly",
  "无损，体积大": "Lossless, large files",
  "不压缩，做后期用": "Uncompressed, for editing",
  "小，部分老设备不认": "Small; some old devices cannot play it",
  "苹果那套": "Apple ecosystem",
  "内置，不依赖任何软件": "Built in, needs nothing",
  "下载": "Download",
  "这台机器没认出能借用的软件，内置的照样能用。": "No helper software found; the built-in engines still work.",
  "一个都没装，内置引擎照样能用；下面几个装了会自动接管对应功能。": "None installed; the built-in engines still work. Installing any of these takes over automatically.",
  "这个系统没有可用的文字识别组件": "No OCR component on this system",
  "只有 Windows 10/11 自带识别能在这上面用": "Only the OCR built into Windows 10/11 works here",
  "这台系统不支持文字识别": "Text recognition is not available on this system",
  "音乐、视频换格式，文档转 PDF，图片转格式、改尺寸。": "Convert audio and video, turn documents into PDF, resize or re-encode images.",
  "音视频、文档、图片": "Audio, video, documents, images",
  "乱码转码": "Fix garbled text",
  "要修": "Needs fixing",
  "不用动": "Fine as is",
  "救不回来": "Unrecoverable",
  "能救回来": "Recoverable",
  " 个是别的编码，转一下就不乱码": " in another encoding (converting fixes the garbled text)",
  " 个被存成了乱码字，能按行反推修好": " saved as mojibake (reversed back line by line)",
  " 个当初就把字顶掉了，救不回来": " had characters replaced at the time and cannot be recovered",
  "（原件先备份成 .bak）": " (originals are backed up as .bak first)",
  "；": "; ",
  " 个文件里 ": " files: ",
  " 个文件都不用动：它们本来就是好的，": " files need no change — they were always fine; ",
  "看着乱是打开它的软件认错了编码": "they only look garbled because whatever opens them guessed the wrong encoding.",
  "依据：": "Because: ",
  "例：": "e.g. ",
  "一键修好": "Fix all",
  "看着乱是打开它的软件认错了编码": "they only look garbled because whatever opens them guessed the wrong encoding.",
  "放进来就看懂它是怎么了：要修的，由程序判断该转成什么，不用你选编码。原件先备份成 .bak，转坏了还能拿回来。": "Drop a file in and it tells you exactly what's wrong. When a fix is needed, it picks the right target encoding for you — no encoding choice to make. Originals are backed up as .bak first, so nothing is lost.",
  "文字识别靠包里带的 Tesseract，这个包（龙芯）里没放；系统里也没找到能用的。这一页留着，是告诉你原因，不是坏了。": "Text recognition runs on the Tesseract engine shipped in the package. This build (LoongArch) does not include it, and no usable engine was found on the system. The page stays so you can see why — nothing is broken.",
  "这台 Windows 既没有系统识别组件，包里那份也没找到。\n   设置 → 时间和语言 → 语言和区域 → 中文(简体) → 语言选项 → 添加「光学字符识别」": "This Windows has neither the built-in OCR component nor the copy shipped in the package.\n   Settings → Time & Language → Language & region → Chinese (Simplified) → Language options → add \"Optical character recognition\"",
  "中文可用（包里带的，不装系统组件也能认）": "Chinese available (shipped in the package — no system component needed)",
  "这台 Windows 的识别组件被精简掉了，包里也没带备用引擎，认不了字。\n   设置 → 时间和语言 → 语言和区域 → 中文(简体) → 语言选项 → 添加「光学字符识别」": "This Windows has no OCR component and the package ships no backup engine, so text cannot be read.\n   Settings → Time & Language → Language & region → Chinese (Simplified) → Language options → add \"Optical character recognition\"",
  "只认英文，缺中文语言包": "English only; the Chinese language data is missing",
  "包里带的识别引擎起不来，这台 Windows 缺「通用 C 运行库」。\n   装一次 Windows 更新里的 KB2999226 就能用，装完重开这个工具。": "The recognition engine shipped in this package cannot start: this Windows is missing the Universal C Runtime.\n   Installing KB2999226 from Windows Update fixes it — then reopen this app.",
  "只认英文，装中文语言包后才能认中文": "English only; add the Chinese language data to read Chinese",
  "没有可用的文字识别引擎，所以没有「图片转文字」这一页。装上 Tesseract 再重开一次工具箱，这一页会自己出现。": "No OCR engine on this machine, so there is no Image to text page. Install Tesseract, reopen the toolbox, and the page comes back by itself.",
  "这台机器没有识别引擎": "No OCR engine on this machine",
  "缺中文语言包 chi_sim": "Chinese language data (chi_sim) is missing",
  "只认英文，装中文语言包后才能认中文": "English only — install Chinese language data to read Chinese",
  "中文可用": "Chinese available",
  "这台机器用的是": "This machine uses",
  "（说明）": "Note: ",
  "标注版把差异画在原文件上：红＝改后缺了（原稿有），绿＝改后多了，蓝＝整处不同（亮出原稿那个值），灰＝空格（写成「空格」两个字）。Word 写成 Word 自己的修订，能在「审阅」里直接接受或拒绝，每处还挂一条批注写着原稿是什么；Excel 逐字符上色并带批注；PDF 在原页面用彩色框圈出差异行，扫描件没有文字层框不出来，会明说。页眉页脚和页码自动跳过。": "The marked copy draws differences on the file itself: red = missing after the edit (the original had it), green = added, blue = entirely different (shows the original value), grey = a space (written out as the word for space so it can be seen). Word output uses Word's own tracked changes, so you can accept or reject them under Review, each change also carries a comment with the original text; Excel colours the characters and adds comments; PDF draws coloured boxes around the differing lines on the page. Scanned PDFs have no text layer, so they cannot be boxed, and the tool says so. Headers, footers and page numbers are skipped.",
  "出来的是一份同类型的文件，不是一堆说明": "You get a file of the same type, not a pile of notes",
  "两份都要": "Both",
  "差异清单：一张表列清每一处": "Diff list: one table listing every change",
  "标注版：差异直接画在原文件上（推荐）": "Marked copy: differences drawn on the file itself (recommended)",
  "出什么": "Output",
  "已在用": "In use",
  "没装": "Not installed",
  "7z 要 7-Zip 或 Bandizip 的命令行工具（bz.exe），本机没找到": "7z needs 7-Zip or Bandizip's bz.exe, which is not on this machine",
  "rar 只有 WinRAR 能打，Bandizip 只能解不能打": "rar can only be created by WinRAR; Bandizip opens rar but cannot create it",
  "选文件用「添加文件」按钮。": "Pick files with the Add files button.",
  "智能：先按目录书签，没有就按页面标题": "Smart: outline bookmarks first, then page headings",
  "只按目录书签（PDF 左侧那个大纲）": "Outline bookmarks only (the panel on the left)",
  "只按页面开头标题（第X章、一、附件1）": "Page headings only (Chapter X, numbered sections, Attachment 1)",
  "老办法：按页数 / 抽指定页": "Manual: split by page count / extract pages",
  "智能：自动认空行分段、自动挑分组列": "Smart: split on blank rows, or auto-pick a grouping column",
  "智能拆分：先用空行分段（表格里留空行的地方就是段界），没有空行就自动挑一列（部门、类别、月份这类），挑完会告诉你按哪一列拆的。表头每份都带着。": "Smart splitting: blank rows in the sheet mark where sections end; if there are none, it picks a grouping column automatically (department, category, month and the like) and tells you which one it used. The header row is repeated in every file.",
  "智能拆分按这个顺序找「哪里是另一份」：① 标题行（大字号、加粗、整行合并那种）② 每份开头插的图片 ③ 重复出现的表头 ④ 每段开头同样的文字（比如都从「合同编号：」起头）⑤ 部门、类别、月份这类列的值 ⑥ 最后才看空行——空行只是排版习惯，不一定代表分页。按哪条拆的会写在运行记录里，拆完扫一眼对不对。": "Smart split looks for \"where the next document starts\", in this order: (1) title rows (big, bold, or merged across the sheet); (2) a picture placed at the start of each part; (3) a header row that shows up again further down; (4) the same opening text in each part, like every part starting with \"Contract No.:\"; (5) a column that groups rows (department, category, month); (6) blank rows last of all - blank rows are just layout, they do not always mean a new page. The activity log says which rule was used, so you can check the result."
};

  var ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
  var savedText = new WeakMap();   // textNode -> 原文
  var savedAttr = new WeakMap();   // element -> {attr: 原文}
  var cur = 'zh';


  function byRule(t) {
    var m;
    if ((m = /^用在：(.+)$/.exec(t))) return 'Used in: ' + (D[m[1]] || m[1]);
    if ((m = /^认到 (\d+) 个，已经在下面这些功能里顶上了 —— 不用另外打开它们，也不用在这里点开关。$/.exec(t)))
      return 'Found ' + m[1] + '; already covering the jobs below — no need to open them or flip a switch here.';
    if ((m = /^还差 (\d+) 个能力，装了自动生效（点开看能多干什么）$/.exec(t)))
      return m[1] + ' more abilities available; they switch on by themselves once installed (expand to see what changes)';
    if ((m = /^检测不了：(.+)$/.exec(t))) return 'Cannot check: ' + m[1];
    if ((m = /^由 (.+) 打包$/.exec(t))) return 'Packed by ' + m[1];
    if ((m = /^(\d+) 个文件$/.exec(t))) return m[1] + ' files';
    if ((m = /^共 (\d+) 项$/.exec(t))) return m[1] + ' items';
    if ((m = /^视口 (\d+)×(\d+)，缩放比 ([\d.]+)，屏幕 (\d+)×(\d+)$/.exec(t)))
      return 'Viewport ' + m[1] + 'x' + m[2] + ', zoom ' + m[3] + ', screen ' + m[4] + 'x' + m[5];
    if ((m = /^(\d{1,2}:\d{2}:\d{2})\s+界面就绪，版本 ([\d.]+)，Python ([\d.]+)$/.exec(t)))
      return m[1] + '  Ready, v' + m[2] + ', Python ' + m[3];
    if ((m = /^(\d{1,2}:\d{2}:\d{2})\s+(.*)$/.exec(t))) {
      var body = D[m[2].trim()] || byRule(m[2].trim());
      return body ? m[1] + '  ' + body : null;
    }
    if (t.indexOf('；') > 0) {
      var segs = t.split('；'), out = [];
      for (var k = 0; k < segs.length; k++) {
        if (!/[\u4e00-\u9fa5]/.test(segs[k])) { out.push(segs[k]); continue; }
        var tr = D[segs[k].trim()] || byRule(segs[k].trim());
        if (!tr) return null;
        out.push(tr);
      }
      return out.join('; ');
    }
    return null;
  }

  function norm(s) { return (s || '').trim(); }

  function inBtn(n) {
    var p = n && n.parentNode;
    while (p && p !== document.body) {
      if (p.id === 'lang-btn') return true;
      p = p.parentNode;
    }
    return false;
  }

  function lookup(base) {
    var k = norm(base);
    if (!k) return '';
    return D[k] || byRule(k) || byRule(k.replace(/[。.]$/, '')) || '';
  }

  function applyText(node, to) {
    if (inBtn(node)) return;
    var raw = node.nodeValue;
    if (!raw || !norm(raw)) return;
    if (to === 'zh') {
      var zh = savedText.get(node);
      if (typeof zh === 'string' && node.nodeValue !== zh) node.nodeValue = zh;
      savedText.delete(node);
      return;
    }
    var base = savedText.has(node) ? savedText.get(node) : raw;
    var en = lookup(base);
    if (!en) return;                       // 没有译文：原样留着，别把它当成"原文"记下来
    savedText.set(node, base);
    var out = base.replace(norm(base), function () { return en; });
    if (node.nodeValue !== out) node.nodeValue = out;
  }

  function applyAttrs(el, to) {
    if (inBtn(el)) return;
    var rec = savedAttr.get(el);
    for (var i = 0; i < ATTRS.length; i++) {
      var a = ATTRS[i];
      var v = el.getAttribute && el.getAttribute(a);
      if (!v) continue;
      if (!rec) { rec = {}; savedAttr.set(el, rec); }
      if (to === 'zh') {
        if (a in rec && v !== rec[a]) el.setAttribute(a, rec[a]);
        continue;
      }
      var base = a in rec ? rec[a] : v;
      var en = lookup(base);
      if (!en) continue;
      rec[a] = base;
      var out = base.replace(norm(base), function () { return en; });
      if (v !== out) el.setAttribute(a, out);
    }
  }

  function walk(root, to) {
    if (!root) return;
    var it = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        var p = n.parentNode;
        if (!p) return NodeFilter.FILTER_REJECT;
        var tag = p.nodeName;
        if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'TITLE') return NodeFilter.FILTER_REJECT;
        if (inBtn(n)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var batch = [];
    while (it.nextNode()) batch.push(it.currentNode);
    for (var i = 0; i < batch.length; i++) applyText(batch[i], to);
    var els = root.querySelectorAll ? root.querySelectorAll('*') : [];
    for (var j = 0; j < els.length; j++) applyAttrs(els[j], to);
  }

  function paintBtn() {
    var b = document.getElementById('lang-btn');
    if (!b) return;
    b.setAttribute('data-cur', cur);
    b.title = cur === 'en' ? 'Switch to Chinese / 切到中文' : 'Switch to English / 切到英文';
  }

  function apply(to) {
    if (to !== 'en') to = 'zh';
    cur = to;
    document.documentElement.setAttribute('lang', to === 'en' ? 'en' : 'zh-CN');
    document.body.classList.toggle('lang-en', to === 'en');
    paintBtn();
    // 跑两遍：第一遍可能因为中途节点变动留下漏网的，第二遍补齐。
    // 单次失败也不至于让界面卡在"按钮变了、字没变"的状态。
    for (var pass = 0; pass < 2; pass++) {
      try { walk(document.body, to); } catch (e) { if (window.console) console.warn('i18n', e); }
    }
    try { localStorage.setItem('ft_lang', to); } catch (e) {}
    try {
      document.dispatchEvent(new CustomEvent('ft:lang', { detail: { lang: to } }));
    } catch (e) {}
  }

  function makeBtn() {
    var host = document.querySelector('.top-right');
    if (!host) return;
    var old = document.getElementById('lang-btn');
    if (old) old.parentNode.removeChild(old);
    var b = document.createElement('button');
    b.id = 'lang-btn';
    b.className = 'iconbtn lang-btn';
    b.type = 'button';
    b.innerHTML = '<span class="lb">中</span><span class="lb-bar">|</span><span class="lb">EN</span>';
    b.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      apply(cur === 'en' ? 'zh' : 'en');
    });
    host.insertBefore(b, host.firstChild);
  }

  function initial() {
    var q = '';
    try { q = new URLSearchParams(location.search).get('lang') || ''; } catch (e) {}
    var saved = '';
    try { saved = localStorage.getItem('ft_lang') || ''; } catch (e) {}
    var lang = q || saved || ((navigator.language || '').toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en');
    return lang === 'en' ? 'en' : 'zh';
  }

  function boot() {
    makeBtn();
    apply(initial());
    // app.js 会不断重绘列表和日志，新加进来的节点自动跟着翻
    var queued = false;
    var mo = new MutationObserver(function () {
      if (cur !== 'en' || queued) return;
      queued = true;
      // 下一帧就补翻，别留 120ms 的中文窗口，不然界面会来回闪
      requestAnimationFrame(function () {
        queued = false;
        if (cur !== 'en') return;
        try { walk(document.body, 'en'); } catch (e) {}
      });
    });
    try {
      mo.observe(document.body, { childList: true, subtree: true, characterData: true });
    } catch (e) {}
    setTimeout(function () { apply(cur); }, 600);
    // app.js 偶尔会整块重绘右上角，按钮没了就补回来
    setInterval(function () {
      if (!document.getElementById('lang-btn')) { makeBtn(); paintBtn(); }
    }, 1500);
    window.FTLang = {
      get: function () { return cur; },
      set: apply,
      T: function (zh) {
        if (cur !== 'en' || typeof zh !== 'string') return zh;
        return D[norm(zh)] || byRule(norm(zh)) || zh;
      }
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
