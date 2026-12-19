# 文章示例

文章中带有运行按钮的代码块对应一个审核过的固定样例。读者点击后，浏览器新建一次性 Worker，按需取回本站的静态 Wasm 文件。没有服务器执行接口、在线编译、任意输入框、命令参数或上传接口。示例结果只写入当前页面的纯文本节点，收起即清空。

## 执行边界

- 构建插件按代码块语言和正文 SHA-256 匹配 [examples.json](examples.json)。未匹配的代码块只能复制。运行前页面重新核对显示代码的摘要，不匹配时立即取消。按钮只传入摘要，Worker 只能选择 [integrity.json](integrity.json) 里已有的模块和函数编号。修改页面代码文本不影响执行内容。
- Worker 只接受一次固定示例摘要。模块验证成功后，页面先启动两秒超时计时器，再发出启动确认。如果确认错误或两秒内没有收到确认，Worker 直接退出。静态模块须同源，禁止重定向，取回后先校验 SHA-256。用量上限按解压后的字节计算。摘要用于检查构建一致性，部署链和提供页面的站点仍须可信。
- 三个模块均无宿主导入。程序无法借助运行器访问网络、文件、环境变量、系统命令、DOM 或浏览器存储。WASI 文件操作和退出函数变成陷阱，时钟固定为零。详细原理见 [WebAssembly 安全模型](https://webassembly.org/docs/security/)。
- 每个任务独占一份非共享的 [Wasm 线性内存](https://developer.mozilla.org/en-US/docs/WebAssembly/Reference/JavaScript_interface/Memory/Memory)。正常返回或可捕获的错误路径先清零该内存，主页面收到结果后先[终止 Worker](https://developer.mozilla.org/en-US/docs/Web/API/Worker/terminate)，再显示结果。停止、超时、切到后台或离开页面时直接终止，不复用实例。强制终止时无法保证执行清零回调。浏览器决定物理内存回收时间。静态模块文件可以被 HTTP 缓存。
- 使用 [Web Locks](https://developer.mozilla.org/en-US/docs/Web/API/Web_Locks_API) 在同源、同一存储分区内跨标签互斥。页面和[工作线程](https://developer.mozilla.org/en-US/docs/Web/API/WorkerNavigator/locks)各自获取一把独占锁，均使用 [ifAvailable](https://developer.mozilla.org/en-US/docs/Web/API/LockManager/request) 拒绝排队。执行锁涵盖模块下载、启动确认、执行及内存清零。缺少所需浏览器功能时不运行。不同访客的计算彼此独立，正常静态文件请求仍消耗带宽。
- 读者控制自己的浏览器，本站无法限制其自行打开开发者工具运行其他程序。这里的边界保护本站执行通道，不承诺浏览器引擎不存在漏洞。

| 项目 | 上限与处理 |
| --- | --- |
| 任务并发 | 每个同源存储分区 1 个，同一页面启动间隔 600 毫秒 |
| 下载 | 15 秒，模块解压后 1 MiB |
| 计算 | 单线程，编译及执行超时 2 秒。主线程负责计时，受浏览器调度影响 |
| 死循环 | 函数入口和循环头合计 1,200 万次计量，耗尽即陷阱。计数独立于计时器 |
| 内存 | 线性内存最大 256 页，共 16 MiB，包含 512 KiB 栈。QuickJS 分配器另限 4 MiB |
| 输出 | 模块内最多 4 KiB UTF-8，超出终止，页面使用 textContent |

上限针对示例本身。浏览器的编译器、缓存与页面开销另计。浏览器无法为整个进程设定硬性 CPU 百分比或总内存上限。生产服务器只提供静态资源，无访客计算进程。

## 示例语义

- Python 用 PocketPy。C++ 用 Zig 的 Clang 工具链预编译。TypeScript 用 Node 去除类型后嵌入 QuickJS。两个解释器的代码字符串在离线构建阶段固定，访客不能向解释器提供源代码。
- 函数定义按清单附加固定调用。模型路由示例只计算选择结果，无外部 API 调用。
- 数据结构与算法系列的每个代码块都能直接运行。`requires` 按从 1 开始的文章代码块序号列出所需的前置模板，`fixture` 为只有定义的模板添加示例调用。例题直接运行正文中的测试。结果区可以查看调用并复制包含所有依赖的 Python 程序。
- [dsa.py](dsa.py) 仅在离线构建时处理这批固定的小样例。它为 PocketPy 补齐用到的标准库功能，适配默认参数和生成器表达式。浏览器中的生成器表达式可能先生成列表，内存开销不能用于估计大规模输入。复制、下载的代码保留原始 Python 写法。`expected` 只供测试核对输出，页面实际执行打包后的程序。
- 四篇 Transformer 文章从原文提取类和函数，用 [tensor.py](tensor.py) 实现所需的前向算子，以[小尺寸确定性输入](fixtures/)替代原文的大模型入口。只演示前向计算，无法用于训练、GPU 或性能评测。原文和复制按钮保留完整 PyTorch 代码。离线可选核对脚本 [compare.py](compare.py) 用相同权重及输入与原生 PyTorch 比较，容差为 1e-5。该脚本直接执行经审核的本地定义，只在可信开发环境中运行，不随网站发布。

## 维护与重建

日常使用 `npm ci` 和 `npm run build`，无需安装 Python 和编译器。构建先运行 `npm run test:examples`，检查输入清单、二进制摘要、导入导出、循环计量、内存增长上限、耗尽预算、非法编号和回归输出。验证在有限时的独立 Node Worker 中进行。

新代码默认不能运行。审核通过后再更新清单中的文章名、语言、编号、代码摘要及固定输入。代码摘要按围栏内 UTF-8 文本取值，统一 LF 并去除首尾空白。同步更新 check.mjs 的预期输出和所需的驱动程序。不要用读者提交的内容生成清单。

调整算法系列的代码块顺序时，同步调整清单中的顺序与 `requires`，列出本次执行用到的所有前置块。每个代码块都要有独立的非空结果。普通站点构建强制刷新 Astro 内容缓存，使清单变化也能更新未改动的文章。浏览器测试按正文顺序核对摘要、运行输出和复制内容。

仅在重建模块时需要以下依赖。将两个来源包校验后在同一临时目录解压，保留原目录名。

| 来源 | SHA-256 |
| --- | --- |
| [PocketPy 2.1.5](https://codeload.github.com/pocketpy/pocketpy/tar.gz/refs/tags/v2.1.5) | `eb7e8d9285d3848c2bc108b41fed4c49ea47df6b0018362319d2736a6f5821e1` |
| [QuickJS 2025-09-13](https://bellard.org/quickjs/quickjs-2025-09-13-2.tar.xz) | `996c6b5018fc955ad4d06426d0e9cb713685a00c825aa5c0418bd53f7df8b0b4` |

使用 Zig 0.14.1、Node 22.13 以上、Python 3.11 以上及 wasmtime 37.0.0。WABT 由项目锁文件提供。重建会覆盖三个模块并更新完整性清单。

```sh
npm ci
python3 runner/build.py /path/to/extracted-sources
# 只在可信的开发环境下使用，逐条运行已审核的完整 Python 示例
python3 -B runner/compare-dsa.py
npm run build
# 另行安装 CPU 版 PyTorch 后可运行
python3 runner/compare.py
```

编译器与 Python 的版本可能影响二进制摘要。提交前复核生成的变更和[第三方许可](../public/example-licenses.txt)。发布前自动执行 `npm run test:browser`。本地可在 `npm run build` 后用已安装的 Chrome 运行同一套测试。Playwright 拦截网络请求，只从 dist 提供文件。测试覆盖全部已审核示例、显示内容不匹配、无效编号、缺失启动确认、跨标签与工作线程竞争、停止、损坏或过大的模块、超时、页面离开及失败后重试。
