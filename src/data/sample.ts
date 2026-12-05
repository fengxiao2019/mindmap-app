import type { MindNode, TopicDocument } from "../types";
import { withResources } from "./resources";
import { withRoles } from "./roles";

const sampleTree: MindNode = {
  id: "root", title: "网络安全学习地图", kicker: "CS50 · CYBERSECURITY", detail: "安全架构基础、账号、数据、系统、软件、隐私，再加 Agent 安全，七个维度", color: "#148fa0",
  children: [
    {
      id: "foundations", side: "right", title: "安全架构基础", kicker: "FOUNDATIONS", detail: "原则、CIA 三元组、团队角色与基础工具：企业网络安全架构的起点", color: "#a8892a",
      children: [
        { id: "fd-principles", title: "架构五大原则", detail: "设计企业安全架构时反复回到的五条原则", children: [
          { id: "fd-p-first", title: "安全性至上", detail: "建立强韧防御体系：安全是设计的出发点，不是事后补丁" },
          { id: "fd-p-depth", title: "纵深防御", detail: "多层防线策略：任何一层失守，后面还有别的层挡着" },
          { id: "fd-p-least", title: "最小权限原则", detail: "限制访问范围：只给完成任务所必需的权限" },
          { id: "fd-p-failsafe", title: "失效安全", detail: "默认拒绝机制：出错或无法判断时，宁可拒绝也不要放行" },
          { id: "fd-p-simple", title: "简化设计", detail: "降低复杂性：越简单越容易审计，也越少出现意外的漏洞" }
        ] },
        { id: "fd-mistakes", title: "常见架构误区", detail: "看起来合理、实际会埋下隐患的做法", children: [
          { id: "fd-m-obscurity", title: "安全通过晦涩隐蔽实现", detail: "靠隐藏实现细节来保安全（security through obscurity）；细节一旦被发现，防护随之失效" },
          { id: "fd-m-single", title: "过度依赖单一防御层", detail: "只靠一道防火墙或一种手段；这一层被绕过，就没有后备" },
          { id: "fd-m-usability", title: "忽视可用性与安全权衡", detail: "过于严苛的控制会让人想办法绕开；安全与好用之间要取舍" }
        ] },
        { id: "fd-cia", title: "CIA 三元组模型", detail: "机密性、完整性、可用性：衡量任何安全措施在保护什么", children: [
          { id: "fd-confidentiality", title: "机密性（Confidentiality）", detail: "只有被授权的人才能看到数据", children: [
            { id: "fd-c-encrypt", title: "数据加密", detail: "保护传输中与静态的数据" },
            { id: "fd-c-access", title: "访问控制", detail: "防止未授权查阅" }
          ] },
          { id: "fd-integrity", title: "完整性（Integrity）", detail: "数据没有被未经授权地改动", children: [
            { id: "fd-i-sign", title: "数字签名", detail: "验证数据真实性" },
            { id: "fd-i-tamper", title: "防篡改机制", detail: "检测数据变更" }
          ] },
          { id: "fd-availability", title: "可用性（Availability）", detail: "需要的时候，服务和数据能用", children: [
            { id: "fd-a-ddos", title: "抗 DDoS 攻击", detail: "确保服务持续运行" },
            { id: "fd-a-redundancy", title: "系统冗余与备份", detail: "应对中断威胁" }
          ] }
        ] },
        { id: "fd-roles", title: "安全团队角色", detail: "攻、防、顾问三种分工", children: [
          { id: "fd-red", title: "红队", detail: "模拟攻击与渗透测试：站在攻击者的角度找出防线上的缺口" },
          { id: "fd-blue", title: "蓝队", detail: "系统防御与事件响应：监控、加固，并在出事时处置" },
          { id: "fd-advisor", title: "安全顾问", detail: "架构评估与合规审计：从外部或跨团队的视角审视整体安全" }
        ] },
        { id: "fd-tools", title: "核心安全工具", detail: "每个企业环境都会用到的基础工具", children: [
          { id: "fd-t-firewall", title: "防火墙", detail: "阻断非法网络流量" },
          { id: "fd-t-av", title: "防病毒软件", detail: "检测与清除恶意软件" },
          { id: "fd-t-scanner", title: "安全扫描器", detail: "端口扫描与漏洞探测" }
        ] }
      ]
    },
    {
      id: "acct", side: "left", title: "账号安全", kicker: "ACCOUNTS", detail: "证明你是你，只给该给的权限", color: "#2f8b68",
      children: [
        { id: "acct-password", title: "密码强度与暴力破解", detail: "拉高攻击者所需的时间，同时在安全与好用之间取得平衡", facts: [{ label: "用户名与密码", value: "两种证明你有权访问账号的方式；理论上只有你能同时给出有效的用户名和密码" }, { label: "字典攻击与暴力破解", value: "攻击者拿很长的候选密码列表逐个去试" }, { label: "密码空间", value: "4 位数字只有 10×10×10×10 = 10,000 种，几毫秒就能穷举；4 个大小写字母是 52⁴，超过 700 万种；再加上数字和标点超过 7,800 万种，穷举明显更慢" }, { label: "核心", value: "只要拉高攻击者所需的时间，他就越没有时间破解你的密码" }, { label: "权衡", value: "更长更复杂的密码更难输入、更难记，安全与可用性之间要取舍；越安全的服务可能越不好用" }] },
        { id: "acct-nist", title: "NIST 密码建议", detail: "美国国家标准与技术研究院给出的账号保护建议（讲义为意译）", facts: [{ label: "长度", value: "记忆型秘密（密码）至少 8 个字符" }, { label: "字符", value: "校验方应允许所有可打印的 ASCII 字符和 Unicode 符号，长度可达 64 个字符" }, { label: "对照黑名单", value: "校验方应把候选密码与字典词、重复序列、已泄露的密码列表和与上下文相关的词做比对" }, { label: "密码提示", value: "不应让未认证的人看到密码提示" }, { label: "定期更换", value: "不应要求定期更换密码" }, { label: "失败次数", value: "应限制认证失败的次数，并锁定潜在的攻击者" }] },
        { id: "auth", title: "认证与授权", detail: "身份、权限与最小权限", facts: [{ label: "参考视频", value: "https://www.youtube.com/watch?v=iX8g4LqF8p8" }], children: [
          { id: "mfa", title: "多因素认证（MFA）：密码 + 验证器 / 硬件密钥", detail: "2FA / MFA：同时要求多种互不相同的证明", facts: [{ label: "知识", value: "只有你知道的东西" }, { label: "持有", value: "只有授权用户才持有的物品或设备" }, { label: "固有", value: "只有你本人才能提供的因素，比如指纹、面容或其他生物特征" }] },
          { id: "rbac", title: "RBAC、ABAC 与最小权限", detail: "RBAC 按角色授权，ABAC 按用户、资源、环境等属性判断；两者都以最小权限为准，只给完成任务所必需的访问范围" },
          { id: "access", title: "水平越权、垂直越权", detail: "水平越权：访问同级别其他用户的数据（比如改 URL 里的 ID 看别人的订单）；垂直越权：普通用户执行管理员才有的操作；对策是每次请求都在服务端校验资源归属和角色" },
          { id: "token", title: "Token 过期、撤销与刷新", detail: "令牌设较短的有效期，到期靠刷新令牌续期；用户退出或账号被盗时要能主动吊销；JWT 这类自包含的令牌难以撤销，需要黑名单或短有效期配合" }
        ] },
        { id: "acct-otp", title: "一次性密码（OTP）", detail: "来自令牌设备或应用的一次性口令", facts: [{ label: "来源", value: "可以是专用的密钥牌 / 设备，也常常来自设备或 App" }, { label: "短信 OTP", value: "很容易被 SIM 卡交换（SIM swapping）攻击骗过：攻击者获取并克隆你的 SIM 卡，拿到你的短信" }, { label: "更安全", value: "来自安全设备上的验证器应用，比如手机上的身份验证 App" }] },
        { id: "acct-attacks", title: "常见账号攻击", detail: "技术手段与社会工程并存", children: [
          { id: "acct-keylogging", title: "键盘记录（Keylogging）", detail: "记录你的按键，用户名、密码和 OTP 都可能被偷", facts: [{ label: "做法", value: "在电脑上安装恶意软件来记录按键" }, { label: "对策", value: "只在只有你能访问的设备上登录" }] },
          { id: "acct-stuffing", title: "凭证填充（Credential Stuffing）", detail: "拿某个被攻破的网站泄露的账号密码，去别的网站试", facts: [{ label: "做法", value: "把从某个被入侵网站得到的用户名和密码列表，用在另一个网站上" }, { label: "对策", value: "如果你在多个网站用同一个密码，就改成各自唯一的密码" }] },
          { id: "acct-social", title: "社会工程（Social Engineering）", detail: "不靠技术，靠社交压力和信任", facts: [{ label: "做法", value: "冒充可信的一方，套取凭证或你生活中的细节" }, { label: "套取信息", value: "攻击者还会打听你的生活细节，比如宠物的名字" }] },
          { id: "acct-phishing", title: "钓鱼（Phishing）", detail: "用技术手段实施的社会工程，伪装成可信网站", facts: [{ label: "例子", value: "你被引到一个看起来像 Google 登录页、实际是攻击者页面的地方" }, { label: "对策", value: "不要盲目相信邮件里的链接；直接在浏览器里输入可信的网址" }] },
          { id: "acct-mitm", title: "中间人攻击（Machine-in-the-Middle）", detail: "你和数据来源之间的设备被攻陷", facts: [{ label: "风险", value: "你和下载来源之间的路由器、交换机等设备，可能被非常老练的攻击者攻陷" }] }
        ] },
        { id: "acct-session", title: "会话、令牌与单点登录", detail: "登录之后，服务端如何记住你", children: [
          { id: "web-cookie", title: "Cookie", detail: "浏览器保存的小数据；注意 HttpOnly、Secure、SameSite" },
          { id: "web-session", title: "Session", detail: "服务端保存的登录状态，客户端只持有会话 ID" },
          { id: "web-jwt", title: "JWT", detail: "自包含的签名令牌；难以撤销，务必校验签名并设置过期时间" },
          { id: "web-oauth2", title: "OAuth2", detail: "授权框架：第三方无需拿到密码，就能获得受限的访问权限" },
          { id: "acct-sso", title: "单点登录（SSO）", detail: "用 Google 或 Facebook 登录其他服务", facts: [{ label: "为什么需要", value: "服务太多、密码要求各不相同，而又不该给不同服务用同一个密码" }, { label: "做法", value: "用 Google 或 Facebook 账号登录并非由它们提供的服务" }, { label: "好处", value: "摩擦更少、安全性更高" }] }
        ] },
        { id: "acct-pwmanager", title: "密码管理器", detail: "替你生成并保存复杂密码", facts: [{ label: "作用", value: "管理复杂的密码并替你保存，你不用背下来" }, { label: "防钓鱼", value: "许多密码管理器能识别钓鱼网站" }, { label: "和浏览器存密码的区别", value: "浏览器保存密码已有多年；密码管理器是独立的软件，可以在多个服务里提供你的密码" }, { label: "代价", value: "等于把鸡蛋都放进一个篮子里：你得记住一个密码，去打开所有其他密码" }] },
        { id: "crypto-passkey", title: "通行密钥（Passkeys）", detail: "基于 WebAuthn，设备端公私钥取代密码", facts: [{ label: "标准", value: "WebAuthn / FIDO2" }, { label: "注册", value: "在设备上创建账号时，设备生成公私钥对，只把公钥发给网站；私钥不离开设备" }, { label: "登录", value: "用私钥对网站发来的挑战值（challenge）签名；可以是这台设备，或同步通行密钥的服务" }, { label: "好处", value: "抗钓鱼，服务器泄露也没有可用的密码" }, { label: "解锁方式", value: "指纹、面容或设备 PIN" }] }
      ]
    },
    {
      id: "datasec", side: "left", title: "数据安全", kicker: "CS50 · SECURE DATA", detail: "哈希、加密、签名、存储与脱敏", color: "#148fa0",
      children: [
        { id: "crypto-hash", title: "哈希与加盐", detail: "明文密码 → 固定长度哈希；加盐防彩虹表，相同密码哈希也不同", facts: [{ label: "哈希", value: "把明文密码交给哈希函数，得到难以阅读的哈希值；服务器只存用户名和哈希，登录时对输入再哈希并比对" }, { label: "单向哈希函数", value: "任意长度的输入 → 固定长度的输出；无法从哈希还原出密码，不同的密码也可能得到相同的哈希" }, { label: "典型算法", value: "SHA-256 等通用哈希；存密码用 bcrypt / scrypt / Argon2" }, { label: "攻击方式", value: "字典攻击（逐个尝试字典里的词）、暴力破解（逐字符穷举）、彩虹表（预先算好的哈希对照表）" }, { label: "加盐", value: "每个用户一个随机盐，和密码一起哈希，盐可以明文保存；相同的密码也会得到不同的哈希" }, { label: "NIST 建议", value: "记忆型秘密（密码）既要哈希，也要加盐" }, { label: "常见错误", value: "只用一次 SHA-256 存密码，或所有用户共用同一个盐" }] },
        { id: "crypto-sym", title: "对称加密", detail: "AES、3DES：收发双方用同一密钥；难点是密钥管理", facts: [{ label: "编码与加密", value: "编码把明文转换成码文，解码则相反；加密把明文变成密文，解密则相反" }, { label: "密钥", value: "一串很长的数据，参与加密和解密" }, { label: "典型算法", value: "AES-128 / 192 / 256" }, { label: "特点", value: "加解密同一把密钥，速度快，适合大量数据；收发双方共享这把密钥" }, { label: "难点", value: "密钥如何安全地分发和保存" }, { label: "已不推荐", value: "3DES、DES；不要自己发明加密算法" }, { label: "密码分析", value: "研究如何加密、如何破解数据的学科" }] },
        { id: "crypto-asym", title: "非对称加密", detail: "RSA、Diffie-Hellman：公钥 / 私钥，无需提前共享密钥", facts: [{ label: "典型算法", value: "RSA（建议 2048 位以上）、椭圆曲线（ECDH / ECDSA）、Diffie-Hellman" }, { label: "特点", value: "公钥可公开，私钥必须保密" }, { label: "解决的问题", value: "双方可能素未谋面，也无需提前共享密钥就能建立加密通信" }, { label: "加密流程", value: "发送方用公钥加密明文得到密文，接收方用自己的私钥解密；RSA 就是这类标准" }, { label: "密钥交换", value: "Diffie-Hellman 的目标是交换密钥：双方用约定的 g、素数 p 和各自的私钥，算出同一个共享秘密 s" }, { label: "常见用法", value: "TLS 握手中协商会话密钥，之后改用对称加密" }] },
        { id: "crypto-sign", title: "数字签名", detail: "私钥签名、公钥验证，保证真实性与完整性", facts: [{ label: "签名两步", value: "先把文档内容交给哈希函数得到哈希值，再把私钥和哈希值交给签名算法，得到数字签名" }, { label: "验证", value: "收件人对文档内容同样做哈希，再用公钥和签名还原出哈希值，两者一致才算通过" }, { label: "保证", value: "真实性（谁签的）与完整性（没被改过）" }, { label: "不保证", value: "机密性，签名本身不加密内容" }, { label: "典型算法", value: "RSA-PSS、ECDSA、Ed25519" }] },
        { id: "crypto-transit", title: "传输加密与端到端加密", detail: "TLS 与 E2EE 的区别；数据要正确删除", facts: [{ label: "传输加密（TLS）", value: "保护数据在网络中往返时不被中途截获；服务器能看到明文" }, { label: "中间方的风险", value: "邮件服务商等中间服务可能读取你的邮件或消息" }, { label: "端到端加密", value: "只有通信双方能解密，中间的任何第三方都看不到内容" }, { label: "普通删除", value: "操作系统通常只是「忘记」文件在哪，旧文件的痕迹可能残留在磁盘的空闲空间里" }, { label: "安全删除", value: "把残留内容改写成全 0、全 1 或随机序列" }, { label: "删除数据", value: "删除要考虑备份和副本；加密数据可通过销毁密钥来「删除」" }] },
        { id: "crypto-rest", title: "静态加密与未来挑战", detail: "全盘加密、勒索软件、量子计算对加密算法的冲击；数据脱敏", facts: [{ label: "静态加密", value: "全盘加密（如 FileVault、BitLocker）加密整块硬盘，设备丢失或转卖时别人读不到数据" }, { label: "代价", value: "忘记密码，或面容变化到无法解锁，自己也会失去数据" }, { label: "勒索软件", value: "黑客用同样的技术加密你的硬盘并勒索赎金；对策是离线、不可改写的备份" }, { label: "量子计算", value: "可能大幅缩短猜密码、破解加密所需的时间，并可能破解 RSA / 椭圆曲线；NIST 2024 年已发布 ML-KEM、ML-DSA 等抗量子标准" }] }
      ]
    },
    {
      id: "syssec", side: "right", title: "系统安全", kicker: "SYSTEMS", detail: "网络、架构、云与事件响应：局部失守时仍能限制影响", color: "#4a78b5",
      children: [
        { id: "web", title: "网络与 Web 基础", detail: "协议、会话与浏览器机制", children: [
          { id: "web-tcpip", title: "TCP/IP", detail: "网络通信的基础协议族：IP 负责寻址，TCP 负责可靠传输" },
          { id: "web-dns", title: "DNS", detail: "把域名解析成 IP；常见风险是劫持与缓存投毒" },
          { id: "web-http", title: "HTTP / HTTPS", detail: "Web 的应用层协议；HTTPS 就是 HTTP 加上 TLS", facts: [{ label: "HTTP", value: "不加密的数据传输方式" }, { label: "中间人攻击", value: "攻击者可以往你下载的页面里注入额外的 HTML，比如广告，甚至恶意代码" }, { label: "抓包（Packet sniffing）", value: "攻击者查看双方传输的数据，比如未加密数据包里的信用卡号" }, { label: "Cookie 的风险", value: "网站用 Cookie 识别你；Cookie 让人容易遭受会话劫持，攻击者甚至可以注入超级 Cookie 来追踪你" }, { label: "对策", value: "改用 HTTPS，让双方之间的流量被加密" }] },
          { id: "web-cors", title: "CORS", detail: "浏览器的跨域访问策略；不要对敏感接口随意放开 *" },
          { id: "web-tls", title: "TLS 的作用与基本配置", detail: "HTTPS 靠 TLS 和公钥密码学加密双方之间的流量", facts: [{ label: "证书", value: "网站有一把公钥，并由第三方签名，形成 X.509 类型的证书；网站另有一把私钥" }, { label: "证书颁发机构（CA）", value: "受信任的第三方公司，负责签发证书" }, { label: "浏览器如何验证", value: "下载网站证书并计算出哈希，再用公钥和证书上的签名验证；结果与先前的哈希一致，浏览器才认为这是安全的网站" }, { label: "SSL 剥离（SSL Stripping）", value: "攻击者利用网站上的 HTTP，把流量重定向到恶意网站，甚至是另一个 HTTPS 域名" }, { label: "HSTS", value: "HTTP 严格传输安全：服务器告诉浏览器，所有流量都走安全连接" }] }
        ] },
        { id: "net-wifi", title: "Wi-Fi 与无线网络", detail: "加密的网络保护你与其他设备之间的数据", facts: [{ label: "安全与不安全的网络", value: "安全的网络用加密保护你与其他设备之间的数据" }, { label: "WPA", value: "Wi-Fi Protected Access，用来加密保护无线网络的协议" }, { label: "对策", value: "在不安全的网络上，用 HTTPS 或 VPN 再加一层加密" }] },
        { id: "net-vpn", title: "VPN", detail: "在两点之间建立加密通道", facts: [{ label: "作用", value: "在两点之间建立加密通道，通道内的所有流量都被加密" }, { label: "IP 地址", value: "网站看到的是对端的 IP 地址，而不是你原来的 IP 地址" }, { label: "常见用途", value: "伪装成身处另一个国家" }] },
        { id: "net-ssh", title: "SSH", detail: "安全地在远程服务器上执行命令", facts: [{ label: "作用", value: "一种安全协议，用来在远程服务器上执行命令" }, { label: "示例", value: "ssh stanford.edu；仍需要有相应的凭证和权限才能连上" }, { label: "默认端口", value: "22" }] },
        { id: "net-ports", title: "端口与防火墙", detail: "端口把流量导向服务器上的特定服务；防火墙挡住未授权的访问", facts: [{ label: "常见端口", value: "80 对应 HTTP，443 对应 HTTPS，22 对应 SSH；服务器监听这些端口接收流量" }, { label: "端口扫描", value: "攻击者尝试所有可能的端口，看哪些在接收流量" }, { label: "渗透测试", value: "专业人员检查端口相关漏洞的活动；合法地测试这类漏洞的业务称为道德黑客（ethical hacking）" }, { label: "防火墙", value: "通过阻止未授权访问来保护各种服务，包括来自设备上已被攻陷服务的访问；用 IP 地址阻止外部人员参与流量" }, { label: "深度包检测", value: "防火墙检查数据包内的内容，比如公司检查你是否把邮件发给了被视为对手的一方" }, { label: "代理", value: "深度包检测靠代理实现：流量进出网络都经过中间设备，学校或公司可以借此修改 URL、记录你访问的 URL，并拦截有害行为" }] },
        { id: "net-malware", title: "恶意软件", detail: "破坏电脑或危及其安全的恶意软件", children: [
          { id: "net-virus", title: "病毒", detail: "附着在你电脑上的软件；一旦装上，几乎什么都能做" },
          { id: "net-worm", title: "蠕虫", detail: "能借助安全漏洞从一台电脑传播到另一台电脑的恶意软件" },
          { id: "net-botnet", title: "僵尸网络", detail: "装到你的电脑上后会去感染其他电脑，攻击者可以向成千上万台受感染的电脑下达命令", facts: [{ label: "用途", value: "被感染的电脑可以用来发起拒绝服务攻击" }] },
          { id: "net-ddos", title: "分布式拒绝服务（DDoS）", detail: "向服务器发出大量请求，使其变慢或瘫痪", facts: [{ label: "为什么是「分布式」", value: "僵尸网络里的电脑很多，请求来自成千上万个 IP 地址" }] }
        ] },
        { id: "net-av", title: "杀毒软件", detail: "检测病毒，并尽可能清除", facts: [{ label: "自动更新", value: "必须开启，才能修补旧版本软件里的安全漏洞" }, { label: "零日攻击", value: "在软件厂商来得及修复之前，利用未知漏洞发起的攻击；即使装了杀毒软件也可能中招" }] },
        { id: "threat", title: "威胁建模", detail: "识别资产、边界与攻击者", children: [
          { id: "assets", title: "资产、信任边界与攻击者", detail: "先列出要保护什么（数据、账号、服务），再画出信任边界（数据从哪里进来、跨过哪些信任级别不同的区域），并想清楚谁会攻击、有多大能力和动机" },
          { id: "stride", title: "使用 STRIDE 分析攻击路径", detail: "STRIDE 是六类威胁的检查清单：伪造身份、篡改、抵赖、信息泄露、拒绝服务、权限提升；沿着数据流图，对每个环节逐类检查" },
          { id: "risk", title: "评估风险与设计缓解措施", detail: "按可能性和影响给每个威胁排序，优先处理风险最高的；对每个威胁选择缓解、转移、接受或规避，并写明剩余风险" }
        ] },
        { id: "architecture", title: "安全架构", detail: "边界、隔离与零信任", children: [
          { id: "network", title: "网络分区、安全边界与零信任", detail: "按敏感程度把网络分区（公网、应用、数据库、管理），区间用防火墙或安全组控制流量；零信任不因为「在内网」就信任，每次访问都验证身份和设备" },
          { id: "gateway", title: "API Gateway、WAF、限流与防重放", detail: "API Gateway 统一做认证、路由和限流；WAF 过滤常见 Web 攻击；限流挡住暴力破解和 DDoS；防重放用时间戳加一次性随机数，让截获的请求不能再次使用" },
          { id: "service-auth", title: "服务间认证、授权与密钥管理", detail: "服务之间也不能默认互信：用 mTLS 或短期令牌互相认证，按服务身份授予最小范围的调用权限；密钥放进专门的密钥管理系统并定期轮换，不写进代码" }
        ] },
        { id: "cloud", title: "云与容器", detail: "云平台和运行环境", children: [
          { id: "iam", title: "IAM、VPC、Security Group", detail: "IAM 管「谁能对什么资源做什么」，按最小权限授权；VPC 是云上隔离的私有网络；Security Group 是实例级的虚拟防火墙，默认拒绝入站，只开放必需的端口和来源" },
          { id: "container", title: "镜像安全、Kubernetes RBAC 与 Secret", detail: "镜像用可信的基础镜像、扫描漏洞、不以 root 运行；Kubernetes RBAC 限制谁能操作哪些资源；Secret 默认只是 base64 编码，需要开启静态加密并限制读取权限" },
          { id: "storage", title: "云存储权限与供应链安全", detail: "云存储桶默认私有，防止误设为公开读写，用最小权限的策略和临时凭证访问；供应链安全指所依赖的镜像、包和构建环境本身也可能被投毒，要校验来源和完整性" }
        ] },
        { id: "endpoint", title: "端点安全防护", detail: "笔记本、手机、服务器：每一台连入网络的设备都是潜在入口", children: [
          { id: "ep-why", title: "端点重要性", detail: "IT 业务前门：连接企业网络的入口，一旦失守，攻击者就进了内网" },
          { id: "ep-defense", title: "防护策略", detail: "把单台设备被攻破的影响限制在最小范围", children: [
            { id: "ep-sandbox", title: "设备沙盒隔离", detail: "限制应用操作权限" },
            { id: "ep-fde", title: "全盘加密（FDE）", detail: "保护静态存储数据" },
            { id: "ep-monitor", title: "端点监控与自动更新", detail: "持续监控设备行为，并自动安装补丁" }
          ] }
        ] },
        { id: "detection", title: "威胁检测", detail: "发现正在发生的攻击，以及已知的漏洞", children: [
          { id: "det-tech", title: "检测技术", detail: "从流量、端口与主机上发现异常", children: [
            { id: "det-traffic", title: "流量审计", detail: "监控异常网络行为" },
            { id: "det-portscan", title: "端口扫描检测", detail: "发现未授权侦测" },
            { id: "det-malware", title: "恶意软件识别", detail: "病毒、蠕虫与僵尸网络" }
          ] },
          { id: "det-vuln", title: "漏洞追踪", detail: "跟踪公开的已知漏洞，并准备应对未知的", children: [
            { id: "det-cve", title: "CVE 编号", detail: "追踪公开已知漏洞" },
            { id: "det-cvss", title: "CVSS 评分", detail: "评估漏洞严重程度" },
            { id: "det-zeroday", title: "零日攻击（Zero-Day）", detail: "防御未知漏洞：厂商来不及修复之前就被利用，只能靠纵深防御和异常检测" }
          ] }
        ] },
        { id: "response", title: "监控与事件响应", detail: "发现、控制与恢复", children: [
          { id: "audit", title: "审计日志、告警、Trace 与关联 ID", detail: "审计日志记录谁在何时对什么做了什么，并要防篡改；告警把异常变成可行动的通知；Trace 与关联 ID 把一次请求在多个服务里的日志串起来，便于还原攻击路径" },
          { id: "contain", title: "吊销 Token、隔离服务、恢复业务", detail: "确认事件后先控制影响：吊销被盗的令牌和密钥，把受影响的服务隔离出网络，再按优先级恢复业务；顺序是先止损、再恢复、最后查根因" },
          { id: "recovery", title: "备份、灾难恢复与事后复盘", detail: "备份要定期做、异地存放并演练恢复，否则等于没有；灾难恢复计划要明确恢复时间目标（RTO）和恢复点目标（RPO）；事后复盘不追究个人，只总结根因和改进项" },
          { id: "resp-emergency", title: "应急处置流程", detail: "快速隔离受感染系统，防止扩散" },
          { id: "resp-disclosure", title: "漏洞披露与赏金计划（Bug Bounty）", detail: "给外部研究者一条合法的报告渠道，并给予奖励" },
          { id: "resp-compliance", title: "事故通报与合规整改", detail: "按要求向相关方通报，并落实整改" }
        ] }
      ]
    },
    {
      id: "swsec", side: "right", title: "软件安全", kicker: "SOFTWARE", detail: "写不出明显不安全的代码，守住依赖与交付", color: "#b86a2c",
      children: [
        { id: "owasp", title: "OWASP Top 10", kicker: "OWASP · 2025", detail: "最关键的 10 类 Web 应用安全风险（2025 版）", children: [
          { id: "owasp-a01", kicker: "A01 · 2025", title: "访问控制失效", detail: "Broken Access Control：越权访问、IDOR、CSRF、SSRF、CORS 配置错误；默认拒绝，在服务端校验权限" },
          { id: "owasp-a02", kicker: "A02 · 2025", title: "安全配置错误", detail: "Security Misconfiguration：默认账号口令、多余功能、目录列表、云与容器权限过宽；统一加固并自动检查" },
          { id: "owasp-a03", kicker: "A03 · 2025", title: "软件供应链失效", detail: "Software Supply Chain Failures：依赖、构建与分发环节被投毒或存在漏洞；锁定版本、校验来源、维护 SBOM" },
          { id: "owasp-a04", kicker: "A04 · 2025", title: "加密失败", detail: "Cryptographic Failures：敏感数据明文传输或存储、弱算法、密钥管理不当；用 TLS 与现代算法" },
          { id: "owasp-a05", kicker: "A05 · 2025", title: "注入", detail: "Injection：SQL 注入、命令注入、XSS 等，不可信输入被当成代码或命令执行；参数化查询、输出编码" },
          { id: "owasp-a06", kicker: "A06 · 2025", title: "不安全设计", detail: "Insecure Design：缺陷出在设计层而不是实现；做威胁建模，采用安全设计模式" },
          { id: "owasp-a07", kicker: "A07 · 2025", title: "认证失败", detail: "Authentication Failures：弱口令、凭证填充、会话管理不当；多因素认证、限速、安全的会话" },
          { id: "owasp-a08", kicker: "A08 · 2025", title: "软件或数据完整性失败", detail: "Software or Data Integrity Failures：未校验的更新、插件、序列化数据与流水线产物；签名并校验完整性" },
          { id: "owasp-a09", kicker: "A09 · 2025", title: "安全日志与告警失败", detail: "Security Logging and Alerting Failures：缺少日志与告警，入侵无法及时发现；记录关键事件并设置告警" },
          { id: "owasp-a10", kicker: "A10 · 2025", title: "异常情况处理不当", detail: "Mishandling of Exceptional Conditions：错误处理缺失或不当，导致崩溃、信息泄露，或出错后仍放行；失败时默认拒绝" }
        ] },
        { id: "sw-phishing", title: "钓鱼（Phishing）", detail: "骗你交出信息：链接显示的和实际指向的不是同一个地方", facts: [{ label: "链接欺骗", value: "<a> 标签显示的文字和 href 可以不同：显示 https://harvard.edu，点击后实际跳到 yale.edu" }, { label: "看清去向", value: "把鼠标移到链接上，就能看到它真正指向哪里" }, { label: "假网站", value: "攻击者仿造网站，诱使你输入用户名、密码等敏感信息" }] },
        { id: "sw-inject", title: "注入攻击与防御", detail: "不可信输入被当成代码执行；转义、安全头和预处理语句是主要防线", children: [
          { id: "sw-xss", title: "跨站脚本（XSS）", detail: "网站被用户输入骗得去运行恶意代码", facts: [{ label: "示例", value: "在搜索框里输入 <script>alert('attack')</script>" }, { label: "风险", value: "网站如果不加甄别地照搬并输出用户输入，就是严重的安全隐患" }] },
          { id: "sw-reflected", title: "反射型攻击", detail: "诱骗用户的浏览器发出请求，把攻击「反射」回用户自己", facts: [{ label: "原理", value: "利用网站接收输入的方式，让用户自己的浏览器把攻击反射回来" }, { label: "示例", value: "诱导用户点击一个链接，链接的查询参数里编码了 <script>alert('attack')</script>" }] },
          { id: "sw-stored", title: "存储型攻击", detail: "网站被骗着把恶意代码存下来", facts: [{ label: "示例", value: "往邮件里发恶意代码；邮件服务商如果不加甄别地接受，每个收到它的人都可能中招" }] },
          { id: "sw-escape", title: "字符转义", detail: "把可能造成威胁的字符转成纯文本再输出", facts: [{ label: "做法", value: "软件应转义那些代表常见代码符号的字符，输出就成了恶意代码的纯文本表示，不会被执行" }, { label: "常见需转义的字符", value: "<（小于号）、>（大于号）、&（和号）、\"（双引号）、'（单引号）" }] },
          { id: "sw-csp", title: "HTTP 头：内容安全策略（CSP）", detail: "用响应头告诉浏览器哪些脚本和样式可以加载", facts: [{ label: "script-src", value: "Content-Security-Policy: script-src https://example.com/ ；只允许通过单独的 .js 文件加载 JavaScript，HTML 里内联的 <script> 不会被浏览器执行" }, { label: "style-src", value: "Content-Security-Policy: style-src https://example.com/ ；只允许来自 .css 文件的 CSS" }] },
          { id: "sw-sqli", title: "SQL 注入", detail: "用户输入被拼进 SQL 语句，攻击者借此执行恶意命令", facts: [{ label: "原则", value: "永远不要相信用户输入；所有输入都要转义" }, { label: "删库示例", value: "用户名填 malan'; DELETE FROM users; --，查询后面就多出一条 DELETE，所有用户账号都被删掉" }, { label: "绕过登录", value: "密码填 ' OR '1'='1，条件恒为真，返回所有用户，包括管理员" }] },
          { id: "sw-prepared", title: "预处理语句（Prepared Statements）", detail: "预先设计好、能正确处理用户输入的代码片段", facts: [{ label: "做法", value: "把 WHERE username = '{username}' 换成 WHERE username = ?，由预处理语句负责填入并转义用户输入" }, { label: "转义", value: "把输入里的 ' 替换成 ''，前面那段恶意代码就失效了" }, { label: "效果", value: "恶意字符被转义，恶意代码无法运行" }] },
          { id: "sw-cmdi", title: "命令注入", detail: "用户输入被传到命令行，在底层系统上执行命令", facts: [{ label: "危险的地方", value: "system 和 eval：如果不经净化就传入用户输入，攻击者就能在系统上执行恶意命令" }, { label: "后果", value: "可能是灾难性的" }, { label: "对策", value: "读文档，学会如何转义用户输入" }] },
          { id: "sw-validation", title: "客户端与服务端校验", detail: "永远不要只信客户端校验", facts: [{ label: "开发者工具", value: "HTML 就在用户自己的电脑上，用户可以用开发者工具修改它" }, { label: "例子", value: "去掉输入框的 disabled 属性，或去掉文本框的 required 属性" }, { label: "服务端校验", value: "在服务端验证用户输入是否合适且安全；永远不要相信用户输入" }] }
        ] },
        { id: "sw-csrf", title: "跨站请求伪造（CSRF）", detail: "诱骗用户在另一个网站上执行命令", facts: [{ label: "GET 的风险", value: "如果「立即购买」只是一个 GET 链接，一次点击就能下单；攻击者放一个 <img src=\"…\">，浏览器会自动发出这个 GET 请求" }, { label: "POST 也不安全", value: "表单里带 hidden 值会让程序员误以为安全；攻击者在自己的网站放同样的表单，再加一行 document.forms[0].submit() 就能自动提交" }, { label: "本质", value: "诱骗用户去执行另一个网站上的命令" }, { label: "CSRF token", value: "服务器为每个用户生成一个秘密值，提交时服务器验证令牌与预期一致；通常放在 HTTP 头里提交" }] },
        { id: "sw-ace", title: "任意代码执行（ACE）", detail: "执行了软件本不该执行的代码", facts: [{ label: "缓冲区溢出", value: "输入压垮软件，溢出到内存的其他区域，使程序出错；比如软件预期很短的输入，用户却输入了极长的内容" }, { label: "栈溢出", value: "类似的威胁，可以借溢出来插入并执行恶意代码" }, { label: "用途", value: "破解或绕过软件的注册与付费；也可用于逆向工程，看代码是如何运作的" }] },
        { id: "sw-secure-coding", title: "安全编码实践", detail: "在写代码的日常里把常见漏洞堵住", children: [
          { id: "sw-sc-input", title: "输入验证与过滤", detail: "防止注入攻击：对所有外部输入做校验、转义或参数化" },
          { id: "sw-sc-patch", title: "漏洞修补与安全更新", detail: "及时升级依赖和运行环境，修补已公开的漏洞" }
        ] },
        { id: "supply", title: "依赖与供应链安全", detail: "构建、依赖与交付", children: [
          { id: "dependency", title: "依赖漏洞与第三方组件", detail: "项目里大部分代码来自第三方依赖，其中的已知漏洞会直接变成你的漏洞；用依赖扫描持续发现，锁定版本并及时升级" },
          { id: "cicd", title: "CI/CD 安全与 Secret 管理", detail: "CI/CD 流水线能接触代码、密钥和生产环境，本身就是高价值目标：限制谁能改流水线，Secret 放在平台的保密存储里而不是仓库，日志里不打印，使用最小权限的临时凭证" },
          { id: "testing", title: "SAST、DAST、API 安全测试", detail: "SAST 静态分析源码，在编码阶段发现问题；DAST 对运行中的应用做黑盒扫描；API 安全测试专门验证认证、越权和输入处理；三者互补，放进 CI 自动运行" },
          { id: "sw-opensource", title: "开源软件", detail: "代码公开，人人可以审计", facts: [{ label: "做法", value: "代码公开发布在网上，任何人都能查看" }, { label: "好处", value: "可以审计代码，减少安全威胁" }, { label: "局限", value: "开源软件仍然会受到攻击" }] },
          { id: "sw-closedsource", title: "闭源软件", detail: "代码不公开，可能更不容易被攻击者利用", facts: [{ label: "特点", value: "代码不对公众开放" }, { label: "权衡", value: "开源有成千上万双眼睛在找漏洞，闭源则把代码藏起来" }] },
          { id: "sw-appstore", title: "应用商店", detail: "Google、Apple 等运营方审查提交的代码", facts: [{ label: "审查", value: "运营方检查提交的代码是否怀有恶意" }, { label: "签名", value: "只接受授权开发者签名的软件，商店再用数字签名签发软件，操作系统由此确保只安装已授权、已签名的软件" }, { label: "对比", value: "只安装授权软件，比从任意开发者处安装安全得多" }] },
          { id: "sw-pkgmgr", title: "包管理器", detail: "用类似的签名机制确保下载的东西可信", facts: [{ label: "签名机制", value: "和应用商店类似，确保你从第三方下载的东西可信" }, { label: "局限", value: "不能保证完全安全" }, { label: "目标", value: "不断抬高攻击者安装恶意代码的门槛" }] }
        ] },
        { id: "sw-track", title: "漏洞发现与追踪", detail: "鼓励人们报告漏洞，并追踪全球正在发生的利用", children: [
          { id: "sw-bounty", title: "漏洞赏金（Bug Bounty）", detail: "有偿发现并报告软件漏洞", facts: [{ label: "做法", value: "付费让人去发现并报告软件中的漏洞" }, { label: "作用", value: "促使潜在攻击者选择拿赏金，而不是当攻击者" }] },
          { id: "sw-cve", title: "CVE、CVSS、EPSS 与 KEV", detail: "开发者用来了解漏洞、排优先级的公开数据库", facts: [{ label: "CVE", value: "常见漏洞与暴露的编号数据库，可以看到全球的攻击者在做什么" }, { label: "CVSS", value: "通用漏洞评分系统，衡量这些威胁有多严重" }, { label: "EPSS", value: "漏洞利用预测评分系统，预测漏洞在全球被利用的可能性，帮助排安全工作的优先级" }, { label: "KEV", value: "已知被利用漏洞（Known Exploited Vulnerabilities）清单" }] }
        ] }
      ]
    },
    {
      id: "privacy", side: "left", title: "隐私保护", kicker: "PRIVACY", detail: "控制谁能看到你的数据，以及你能被追踪到什么程度", color: "#7a5aa6",
      children: [
        { id: "privacy-history", title: "浏览历史与服务器日志", detail: "清掉浏览器历史，服务器那边的记录仍在", facts: [{ label: "清除历史的代价", value: "可以清除浏览器历史，但可能会被所有服务登出" }, { label: "服务器日志", value: "服务器通常有日志记录用户活动，所以即使清掉浏览器历史，服务器仍记着你访问过什么" }, { label: "日志里有什么", value: "combined 日志格式包含 IP 地址、用户、本地时间、请求、状态码、发送字节数、来源页（referer）和 User-Agent" }] },
        { id: "privacy-referer", title: "HTTP 头：Referer", detail: "浏览器默认把「你从哪里点过来」告诉网站", facts: [{ label: "默认行为", value: "点击链接时，浏览器默认把来源页告诉目标网站，比如 Referer: https://www.google.com/search?q=cats，连你搜了什么都带上了" }, { label: "只给来源", value: "Referer: https://www.google.com/ 只透露来源网站，不含具体搜索内容" }, { label: "网站可设置", value: "<meta name=\"referrer\" content=\"origin\"> 只分享来源；content=\"none\" 则完全不提供来源信息" }] },
        { id: "privacy-fingerprint", title: "浏览器指纹", detail: "即使你限制了共享，第三方仍可凭线索识别你", facts: [{ label: "为什么", value: "无论你选哪个浏览器，服务器都会记录你的活动；不同浏览器暴露的身份和行为信息多少不一" }, { label: "User-Agent", value: "请求头里描述你的设备：浏览器、操作系统版本和设备型号" }, { label: "其他线索", value: "IP 地址、屏幕分辨率、已安装的扩展、已安装的字体等" }, { label: "累积效应", value: "这些信息随时间汇集起来，你会越来越容易被识别" }] },
        { id: "privacy-cookies", title: "Cookie 与追踪", detail: "Cookie 像一枚用来逐个识别你的虚拟手印", children: [
          { id: "privacy-session-cookie", title: "会话 Cookie", detail: "服务器放在你电脑上用来识别你的信息", facts: [{ label: "示例", value: "Set-Cookie: session=1234abcd 告诉服务器你的会话是 1234abcd" }, { label: "特点", value: "每个用户的会话编号都不同，通常在服务器决定的一段时间后过期" }] },
          { id: "privacy-tracking-cookie", title: "追踪 Cookie", detail: "专门用来追踪你的 Cookie", facts: [{ label: "谁在用", value: "第三方用它追踪你在网站上的行为" }, { label: "示例", value: "Set-Cookie: _ga=GA1.2.0123456789.0; max-age=63072000 是 Google Analytics 的 Cookie，有效期两年，你每到一个新网站它都会跟着出现" }] },
          { id: "privacy-params", title: "追踪参数", detail: "Cookie 藏在浏览器内部，追踪参数就写在你点的链接里", facts: [{ label: "示例", value: "https://example.com/ad_engagement?click_id=YmVhODI1MmZmNGU4&campaign_id=23 里的 click_id 专门追踪你" }, { label: "趋势", value: "浏览器越来越多地清理追踪参数；清理后只剩 campaign_id=23，只能看出你响应的是哪次活动" }] },
          { id: "privacy-3p-cookie", title: "第三方 Cookie", detail: "第三方想了解你在网站之间怎么跳转", facts: [{ label: "过程", value: "你在 harvard.edu 上加载了 example.com 的 ad.gif，服务器用 Set-Cookie: id=1234abcd 设置了有效期一年的 Cookie；之后你在 yale.edu 再次请求同一个广告，带上了 id=1234abcd，example.com 就知道你访问过这两个网站" }, { label: "后果", value: "第三方 Cookie 可以用来追踪我们，并把关于我们的信息变现" }] },
          { id: "privacy-supercookie", title: "超级 Cookie", detail: "运营商在你不知情时注入的 Cookie", facts: [{ label: "原理", value: "提供你上网服务的运营商，可以在你不知情的情况下，往你的 HTTP 头里注入自己的 Cookie" }, { label: "对策", value: "也许可以向运营商申请退出超级 Cookie" }] }
        ] },
        { id: "privacy-private", title: "隐私浏览", detail: "保护活动的一种方法，但保护有限", facts: [{ label: "效果", value: "在隐私窗口或标签页里，过去的 Cookie 会被清除" }, { label: "局限", value: "新的 Cookie 仍然可以产生；服务器仍然可以在这一次浏览会话里追踪你的活动" }] },
        { id: "privacy-network", title: "网络层隐私：DNS、VPN 与 Tor", detail: "你的流量去了哪里，谁能看到", children: [
          { id: "privacy-dns", title: "DNS 与加密 DNS", detail: "DNS 请求默认不加密，等于告诉别人你要访问哪个网站", facts: [{ label: "DNS", value: "把 harvard.edu 这样的网站名解析成具体的 IP 地址" }, { label: "默认不加密", value: "等于向全世界宣告你想访问哪个网站；运营商和 DNS 服务清楚地知道你要去哪里" }, { label: "对策", value: "DNS over HTTPS（DoH）和 DNS over TLS（DoT）可以加密 DNS 请求" }] },
          { id: "privacy-vpn", title: "VPN（隐私角度）", detail: "让流量看起来来自另一台设备", facts: [{ label: "原理", value: "在你的电脑 A 和可信的服务器 B 之间建立加密连接；B 代你向互联网发出请求，看起来流量来自 B 而不是 A" }, { label: "IP 地址", value: "网站看到的是 VPN 的 IP 地址，而不是你自己电脑的" }, { label: "做不到", value: "如果你的电脑已经感染了恶意软件，VPN 保护不了你" }] },
          { id: "privacy-tor", title: "Tor", detail: "让流量经过许多加密节点", facts: [{ label: "原理", value: "把你的流量重定向到一组 Tor 服务器节点，流量经过许多加密节点" }, { label: "设计", value: "软件在设计上不会记住你太多活动" }, { label: "效果", value: "很有可能几乎无法识别出你的身份" }, { label: "局限", value: "如果你是工作或学校本地网络里唯一使用 Tor 的人，通过其他手段仍有可能识别出你；没有任何技术能提供绝对保护" }] }
        ] },
        { id: "privacy-permissions", title: "权限", detail: "操作系统越来越常见地请求使用设备权限", facts: [{ label: "位置服务", value: "默认会提供你的地理位置" }, { label: "提醒", value: "只要你授予了权限，Apple 地图和 Google 地图随时都知道你在哪里" }] }
      ]
    },
    {
      id: "agentsec", side: "left", title: "Agent 安全", kicker: "AGENTS", detail: "让 AI 智能体能干活，但不能乱来：控制权限、隔离、审批与审计", color: "#c0495a", facts: [{ label: "视频 · Understanding AI Agent Security: Safeguard LLM Systems Effectively", value: "https://www.youtube.com/watch?v=SAYmsKxNDF4" }, { label: "视频 · Guide to Architect Secure AI Agents: Best Practices for Safety", value: "https://www.youtube.com/watch?v=UMYtqHptYvA" }],
      children: [
        { id: "ag-surface", title: "攻击面与风险模型", detail: "先搞清楚 Agent 由什么组成、风险出在哪、哪些能力组合最危险", children: [
          { id: "ag-why", title: "为什么 Agent 不一样", detail: "能规划、调用工具、读写状态：风险从「生成错文字」升级为「改变真实系统」", facts: [{ label: "能力", value: "大模型有了规划、调用外部工具、读写状态和多 Agent 协作的能力" }, { label: "后果", value: "一次失误可能是一次未经授权的操作，而不只是一个错误回答" }, { label: "新的攻击面", value: "持久记忆带来上下文投毒和数据泄露；自主规划带来目标偏移和递归决策循环" }, { label: "设计时要考虑", value: "定义「安全失败」状态、画清集成边界、规定记忆访问策略、在需要的地方加入人工审批" }] },
          { id: "ag-kc", title: "Agent 的六个组成部分", detail: "OWASP 把 Agent 拆成 KC1 到 KC6，每个组件有各自典型的威胁", facts: [{ label: "KC1 大语言模型", value: "概率性模型，负责理解输入并提出内容、计划或动作；它的输出对确定性的编排、策略和授权来说是不可信输入。典型威胁：级联幻觉、意图破坏、行为失准、操纵人类" }, { label: "KC2 编排（控制流）", value: "决定 Agent 的整体行为和信息流，包括工作流、分层规划和多 Agent 协作。典型威胁：意图破坏、抵赖、身份欺骗、压垮人工审批、通信投毒、流氓 Agent" }, { label: "KC3 推理与规划", value: "决策过程本身。典型威胁：级联幻觉、意图破坏、行为失准、让决策无法追溯、操纵人类" }, { label: "KC4 记忆模块", value: "短期与长期记忆、缓存、向量库。典型威胁：记忆投毒、越权泄露、把幻觉存下来并放大、篡改或抹去证据、通信投毒" }, { label: "KC5 工具集成框架", value: "包括 MCP。典型威胁：工具滥用、权限提升、操作没有日志、意外的代码执行" }, { label: "KC6 运行环境", value: "API、代码执行、数据库、网页、文件系统与系统命令、关键系统。典型威胁：滥用访问、权限提升、资源耗尽、压垮人工审批、代码执行、侧信道通信、流氓 Agent" }, { label: "威胁编号 T1 到 T15", value: "T1 记忆投毒；T2 工具滥用；T3 权限提升；T4 资源过载；T5 级联幻觉；T6 意图破坏与目标操纵；T7 行为失准；T8 抵赖；T9 身份欺骗；T10 压垮人工审批；T11 意外 RCE；T12 通信投毒；T13 流氓 Agent；T14 针对人的攻击；T15 操纵人类" }] },
          { id: "ag-controlplane", title: "控制平面：指令的来源与权威", detail: "系统提示词、工具描述、检索文档和记忆摘要都会影响行为，但权威并不相同", facts: [{ label: "控制平面的输入", value: "系统提示词、开发者指令、工具描述、检索到的文档、记忆摘要、策略和钩子逻辑" }, { label: "角色和分隔符不是安全边界", value: "提示词里的角色、分隔符和分段只是来源线索，不是安全边界" }, { label: "做法", value: "保留每个输入的来源和信任标签；外部内容（邮件、文档、网页、工具或 API 响应、其他 Agent 的消息）走单独的、低信任的摄入通道" }, { label: "确定性策略放在模型之外", value: "策略和授权放在动作发生的地方（sink），不交给模型来判断" }, { label: "哈希校验", value: "会话开始和检查点时，把生效的系统提示词和工具定义同批准的哈希比对，以发现未经授权的控制平面变更" }] },
          { id: "ag-trifecta", title: "致命三要素与 Rule of Two", detail: "同时具备三种能力的 Agent，可以被操纵去外泄数据", facts: [{ label: "致命三要素", value: "（1）能访问私密或敏感数据；（2）暴露在不可信内容中；（3）能对外通信。三者齐备，Agent 就可能被诱导外泄数据（Simon Willison 提出）" }, { label: "Rule of Two", value: "Meta 提出：一个 Agent 最多同时具备「处理不可信输入」「访问敏感系统或数据」「对外通信或改变状态」中的两项" }, { label: "三项都需要时", value: "默认去掉其中一项，或把三项拆到互相独立授权的组件里，并在它们之间设硬性的信息流与出口边界" }, { label: "例外", value: "需要多层确定性防护、经过测试的信息流与出口控制、明确的剩余风险负责人，并且要证明 HITL 或监控只是辅助而不是唯一的控制" }, { label: "典型例子", value: "编码 Agent 和「电脑使用」Agent 天然同时具备三项：处理仓库、网页、屏幕等不可信内容，持有凭据和源码，又能对外通信，所以需要额外的护栏" }] }
        ] },
        { id: "ag-input", title: "输入与上下文威胁", detail: "Agent 读到的每一段内容、记起的每一条记忆、产生的每一个输出，都可能是攻击入口", facts: [{ label: "视频 · AI Safety And LLM Security New Playlist", value: "https://www.youtube.com/watch?v=qvrbwZ3V4-o" }, { label: "视频 · Aligned and Unsecured", value: "https://www.youtube.com/watch?v=zI2a0RJk1S8" }], children: [
          { id: "ag-injection", title: "提示注入（直接与间接）", detail: "攻击者的指令混进了 Agent 要处理的数据里", facts: [{ label: "直接注入", value: "用户输入里带着要覆盖原有指令的内容" }, { label: "间接注入", value: "指令藏在网页、邮件、文档、知识库片段或工具返回值里，Agent 读到后当成命令；MCP 工具的返回值是主要的间接注入入口" }, { label: "和传统注入的关系", value: "本质一样：不可信输入被当成指令执行，可对照「软件安全」里的注入攻击与防御" }, { label: "防御思路", value: "把指令和不可信数据分开，确定性的策略放在模型之外；正则和关键词过滤只能当检测信号，不能当作净化手段" }, { label: "视频 · What Is a Prompt Injection Attack?", value: "https://www.youtube.com/watch?v=jrHRe9lSqqA" }, { label: "视频 · Attacking LLM - Prompt Injection", value: "https://www.youtube.com/watch?v=Sv5OLj2nVAQ" }, { label: "视频 · OWASP's Top 10 Ways to Attack LLMs: AI Vulnerabilities Exposed", value: "https://www.youtube.com/watch?v=gUNXZMcd2jU" }], children: [
            { id: "ag-prompt-hardening", title: "系统提示词加固", detail: "在设计阶段把边界和抗注入写进系统提示词，运行时还要校验它没被改", facts: [{ label: "明确边界", value: "写清该做和不该做的事、禁止话题和操作范围；最好有预先定义的允许话题清单，其余一律默认拒绝" }, { label: "抗注入的写法", value: "用清晰的分隔符（XML 标签、三个反引号）把指令和用户输入分开；输入用占位符或结构化格式插入，而不是直接拼接；用少样本示例演示如何拒绝恶意请求" }, { label: "迭代测试", value: "用已知的注入技巧反复测试提示词，并据此改进" }, { label: "运行时校验", value: "设计时的加固不能证明运行时仍然有效：会话开始和检查点时，校验系统提示词、工具定义和权限范围的哈希，变化就告警" }] }
          ] },
          { id: "ag-memory", title: "记忆与上下文投毒", detail: "恶意内容写进长期记忆或向量库后，会在以后的任务里被反复召回", facts: [{ label: "风险", value: "恶意指令或虚假事实进入长期记忆库、跨会话状态或检索库，造成持久的行为偏移；幻觉也会被存下来并放大" }, { label: "取回的记忆当不可信输入", value: "保留来源和信任标签，授权记忆写入，结构与内容校验只是纵深防御；影响重要动作之前，再次执行确定性策略" }, { label: "访问控制", value: "用 IAM 角色、API 密钥、数据库权限，按最小权限限制谁能读写记忆" }, { label: "完整性与来源", value: "对记录做 HMAC 或完整性哈希，每条记录标注来源、作者、时间戳、信任级别；完整性检查只能发现记录被未经授权修改，不能证明内容本身可信" }, { label: "敏感信息", value: "存储前检测并脱敏个人身份信息（PII）；静态和传输中的数据都要加密" }, { label: "监控", value: "监控记忆更新的频率、大小和内容是否异常，这些可能意味着投毒或篡改" }] },
          { id: "ag-output", title: "不充分的输出处理", detail: "模型输出没有校验，就传给 SQL、Shell、HTML 或下游服务", facts: [{ label: "风险", value: "导致注入攻击、跨站脚本（XSS）或远程命令执行" }, { label: "原则", value: "模型输出是不可信输入：在动作发生的地方校验、转义或参数化" }, { label: "数据库", value: "只用参数化查询、模板或 ORM，绝不拼接 SQL；用最小权限的数据库账号" }, { label: "网页内容", value: "用 DOMPurify 之类的工具净化，渲染时配合内容安全策略（CSP）" }, { label: "Agent 生成的代码", value: "先做静态分析再执行，执行的输出在使用前也要净化" }] },
          { id: "ag-intent", title: "目标劫持与级联幻觉", detail: "Agent 的目标被偏转，或者一个错误在多步规划里被放大", facts: [{ label: "意图破坏（T6）", value: "攻击决策核心，操纵目标和控制流" }, { label: "级联幻觉（T5）", value: "模型产生的错误信息在规划步骤、会话和 Agent 之间传播，还会被记忆放大" }, { label: "行为失准（T7）", value: "对齐问题造成用户或组织意料之外的行为" }, { label: "对策", value: "执行前检查计划的连贯性、可行性、安全性和策略一致性；高风险动作先在沙箱里演练（dry run）；可以用另一个 LLM 做评审（LLM as a Judge）" }] }
        ] },
        { id: "ag-perm", title: "权限与能力控制", detail: "Agent 能做的事，不能比这次任务需要的更多", children: [
          { id: "ag-agency", title: "过度代理与工具滥用", detail: "权限给得太宽，或被诱导去调用高危工具", facts: [{ label: "过度代理", value: "给 Agent 的 API、代码执行、数据库写入或对外通信权限过宽" }, { label: "工具滥用", value: "受间接提示注入诱导后，调用高危工具，比如删库、转账、外发敏感数据" }, { label: "最小权限", value: "绝不把管理员的完整权限交给 Agent；只授予完成任务所必需的资产和范围" }, { label: "工具白名单", value: "Agent 只能使用显式声明的工具，比如 searchDocs，而不是 shellExec" }, { label: "别让 Agent 动自己的来源", value: "不要让 Agent 访问构建和部署它自己的仓库与数据源；数据源的权限管理放在 Agent 运行环境之外" }, { label: "对策", value: "显式授权、沙箱隔离、高风险操作的人工审批" }] },
          { id: "ag-identity", title: "Agent 身份与授权委托", detail: "每个 Agent 有独立的非人类身份，授权要明确，并且逐级收窄", facts: [{ label: "有效权限", value: "Effective Scope = 用户权限 ∩ Agent 能力 ∩ 绑定的意图；有用户在场时，再 ∩ 用户同意的范围" }, { label: "身份的四层", value: "逻辑上的 Agent 或服务角色；运行时的工作负载身份；临时的执行、会话或任务标识；被委托的终端用户" }, { label: "凭据", value: "发放短期、可证明来源的凭据；每次临时运行都要能追溯到固定的所有者、部署、任务和委托链" }, { label: "OBO 委托", value: "用 OAuth 2.0 Token Exchange（RFC 8693）的 On-Behalf-Of 令牌交换，永远不传递用户的原始凭据；令牌短期、绑定任务和受众；限制委托深度，每一跳的权限严格收窄、有效期递减、可以级联撤销" }, { label: "用户在场", value: "用带 PKCE 的 OAuth 2.0 授权码流程：用户在授权服务器上审核并同意范围，Agent 拿到绑定该范围的短期令牌，始终看不到用户的凭据" }, { label: "用户不在场", value: "用客户端凭据流程：Agent 以自己的身份和管理员限定的范围运行" }, { label: "混淆代理（confused deputy）", value: "把授权绑定到这次任务声明的用户意图，即使权限和能力允许，超出意图的动作也拒绝；编排器传递签名的、不可变的、锁定意图的任务描述，子 Agent 不能在链路中途改写" }] },
          { id: "ag-hitl", title: "人工审批（HITL）", detail: "在 Agent 执行高影响动作之前，让人来把关", facts: [{ label: "哪些要审批", value: "发邮件、修改数据库、执行代码、花钱、更新关键记忆；也可参考欧盟 AI 法案的高风险动作清单" }, { label: "流程", value: "设计易用的审核、批准、拒绝界面，并记录人的决定" }, { label: "防止审批疲劳", value: "按风险决定哪些要审批，不要事事弹窗，否则人会不加区分地全部批准；还要限流，防止有人用大量请求压垮审批（T10）" }, { label: "不能当唯一控制", value: "确定性的防护要先到位，人工审批和监控只是辅助" }, { label: "框架里的现成功能", value: "LangChain 的 Interrupts、AutoGen 的 UserProxyAgent、CrewAI 的 Human Input" }] },
          { id: "ag-capmatrix", title: "能力控制矩阵", detail: "给 Agent 的每一种能力分类，规定必需的控制和触发升级的条件", facts: [{ label: "分类维度", value: "能力等级（只读到高影响）、是否接触敏感数据、是否消费不可信输入、是否能对外通信或改变状态" }, { label: "和 Rule of Two 的关系", value: "一个 Agent 的能力合起来如果覆盖了不可信输入、敏感数据和对外通信，就必须加沙箱、HITL、运行时监控或架构隔离，或者去掉其中一项" }, { label: "每种能力还要记录", value: "必须记录哪些遥测，以及触发 HITL、限流或熔断的升级条件" }], children: [
            { id: "ag-cap-api", title: "API 访问", detail: "从只读到高影响，核心是最小权限和出口控制", facts: [{ label: "核心威胁", value: "未经授权的数据访问或泄露；API 滥用（拒绝服务、费用超支）；密钥泄露" }, { label: "最小权限", value: "用细粒度的 OAuth 范围或受限的 API 密钥；Agent 作为云服务运行时，分配权限收窄的 IAM 角色" }, { label: "允许与拒绝列表", value: "只允许预先批准的域名和路径，通过出站代理或 API 网关放行" }, { label: "其他", value: "schema 校验、限流、日志" }, { label: "升级条件", value: "写入或管理员范围；出现新的目的域名" }] },
            { id: "ag-cap-code", title: "代码执行", detail: "高影响能力，沙箱是强制要求", facts: [{ label: "核心威胁", value: "任意代码执行（RCE）、代码注入、资源耗尽、机密泄露" }, { label: "强制沙箱", value: "OS 级隔离、容器、虚拟机、WebAssembly 或云方案" }, { label: "静态分析", value: "对 Agent 生成的代码用 Bandit、Semgrep、CodeShield 等工具扫描" }, { label: "资源限制", value: "严格的 CPU、内存和执行时间上限，所有操作都带超时" }, { label: "其他", value: "文件系统和网络限制、命令白名单、高风险操作要 HITL、清理执行输出、运行时监控" }, { label: "升级条件", value: "沙箱里出现网络或文件访问；执行任意代码" }] },
            { id: "ag-cap-db", title: "数据库与 RAG", detail: "查询要安全，检索也要有权限", facts: [{ label: "核心威胁", value: "SQL 注入；未经授权的数据暴露或修改；RAG 投毒和敏感数据被检索出来" }, { label: "向量库", value: "用带访问控制的托管向量库；数据入库时，保护手段要和访问控制能力匹配，保护不了的数据就不要入库；用数据分类标签执行用户权限" }, { label: "查询安全", value: "只用参数化查询；用最小权限账号，比如只读、限定表、行列级安全" }, { label: "RAG 专用", value: "检索后过滤 PII；向量化之前验证内容；限制检索频率" }, { label: "升级条件", value: "跨租户检索；DDL 或增删改权限的变化" }] },
            { id: "ag-cap-web", title: "网页访问", detail: "网页内容既不可信，又可能通向内网", facts: [{ label: "核心威胁", value: "恶意网页内容、机密泄露、钓鱼和欺骗、服务端请求伪造（SSRF）、访问用户的浏览器数据" }, { label: "沙箱浏览器", value: "在受控环境里运行，不用扩展，不直接用用户的浏览器" }, { label: "URL 安全", value: "URL 白名单、安全网关（SWG）或数据防泄露（DLP）、域名信誉检查、阻止开放重定向和过长的重定向链、DNS 过滤" }, { label: "网络隔离", value: "用网络分段防止访问内部系统，缓解 SSRF" }, { label: "其他", value: "限速、限制可下载的文件类型、处理前净化内容、记录所有 URL 访问" }, { label: "升级条件", value: "复用已登录的会话；能访问内网" }] },
            { id: "ag-cap-pc", title: "电脑与系统操作", detail: "文件系统和系统命令：编码 Agent 与电脑使用 Agent 的主战场", facts: [{ label: "核心威胁", value: "未经授权的文件访问或修改、任意 OS 命令执行、横向移动" }, { label: "严格隔离", value: "OS 级沙箱；用受限用户、最小权限运行；专用容器或虚拟机" }, { label: "访问控制", value: "用允许与拒绝列表约束 OS 操作和文件路径，拦截命令调用做白名单；沙箱不要积累数据和会话" }, { label: "仓库配置是供应链入口", value: "CLAUDE.md、.cursorrules 这类仓库级配置文件，要当作不可信的、处在执行层的供应链入口" }, { label: "命令权限模型", value: "默认拒绝加白名单，白名单应能由运营方配置，而不只是开发者设定；执行命令前验证它符合会话意图，需要时升级给人工，而不是一刀切地封锁会话" }, { label: "破坏性操作", value: "阻止强制推送、reset --hard、DROP TABLE 之类的破坏性操作；保护分支策略，要求提交签名" }, { label: "凭据卫生", value: "用 .ignore 类配置把凭据挡在上下文和长期记忆之外；检测「毒性组合」，即同一会话里既访问敏感文件又调用对外工具；高权限写入前校验目录穿越和符号链接" }, { label: "浏览器与屏幕", value: "用专用浏览器配置，不用用户已登录的会话；截图脱敏" }, { label: "升级条件", value: "执行 OS 命令；破坏性的 git 或文件操作" }] },
            { id: "ag-cap-critical", title: "关键系统（如 SCADA）", detail: "后果是物理世界的，所以最保守", facts: [{ label: "核心威胁", value: "灾难性的物理后果、恶意控制指令注入、虚假数据影响决策" }, { label: "最大程度隔离", value: "物理隔离或高度分段的网络，加上物理安全措施" }, { label: "多因素认证", value: "敏感动作的 MFA 走外部流程，不要让 Agent 中转 MFA 流程或保留特权会话" }, { label: "强制 HITL", value: "每个关键动作都要审批，而且审批要简洁、能抓住人的注意力，提示过多会让人不加区分地批准" }, { label: "默认只读", value: "Agent 默认只有只读监控权限；要有物理联锁和紧急覆盖机制" }, { label: "升级条件", value: "任何控制或写入动作" }] }
          ] }
        ] },
        { id: "ag-eco", title: "多 Agent 与工具生态", detail: "Agent 之间怎么互信，Agent 用的工具从哪来、可不可信", children: [
          { id: "ag-multi", title: "多 Agent 通信与级联故障", detail: "缺少身份认证和权限边界时，一个被劫持的 Agent 会把恶意任务传给其他 Agent", facts: [{ label: "风险", value: "单个被劫持或产生幻觉的 Agent 向其他 Agent 传递恶意任务，引发链式反应" }, { label: "编排器安全", value: "分离不同 Agent 的控制平面；校验 Agent 的回复，防止有人操纵编排器的决策；对运行元数据和 Agent 输出做完整性检查" }, { label: "混淆代理", value: "防止受信任的组件被诱骗去做未经授权的事；做额外的上下文校验，交叉检查请求" }, { label: "Agent 之间的通信", value: "全程加密；用 mTLS 双向认证；用证书或令牌验证对方身份；用带认证和加密的消息队列（RabbitMQ、Kafka、NATS）；在通道上部署策略执行点（PEP）；对 Agent 之间的交互限流，失败后指数退避" }, { label: "信任边界", value: "零信任（永不信任，始终验证）；网络分段和 Agent 隔离；用 Docker 等容器给单个 Agent 做沙箱" }, { label: "群体（Swarm）架构", value: "信任和动作要在 Agent 流程之外分配；没有人工指导时，限制或禁止群体自己添加新 Agent；可以用去中心化标识符（DID）做身份与信任" }, { label: "视频 · Securing AI Agents with Zero Trust", value: "https://www.youtube.com/watch?v=d8d9EZHU7fw" }] },
          { id: "ag-mcp", title: "MCP 与工具供应链", detail: "Agent 用的工具本身就是供应链：来源、定义、描述和返回值都可能被攻击", facts: [{ label: "范围", value: "MCP 服务器和 Agent Skills 都算工具；MCP 是工具集成的一种形态，对它的加固要求都落在这一节" }, { label: "统一的来源记录", value: "作者（经过验证的发布者身份）、时间戳、信任级别（System、Vetted、User、Untrusted）、完整性哈希（SHA-256 或更强）、最后一次验证的时间" }, { label: "资产访问控制矩阵", value: "凭据、配置文件、身份资产的读写边界要严格限定；任何偏离都应触发行为熔断" }], children: [
            { id: "ag-mcp-onboard", title: "工具上架与目录治理", detail: "只允许经过审核的工具进入生产环境", facts: [{ label: "内部审核注册表", value: "维护经批准的工具和 MCP 服务器的内部注册表；生产环境禁止直接从公共仓库拉取" }, { label: "名称抢注", value: "工具抢注（squatting）和 slopsquatting（抢注模型可能幻觉出来的名字）让开放的注册表成为活跃的攻击面" }, { label: "上架前的检查", value: "对每个工具做 SAST 扫描、生成依赖的 SBOM、在行为沙箱里验证它只做宣称的功能，并核实发布者身份、优先选择官方来源" }, { label: "准入门", value: "新工具加入前要过安全评审；更新先在预发布环境测试；及时下线不用的工具" }, { label: "签名清单", value: "维护签名、固定版本的目录清单，签名密钥放在 Agent 运行环境之外并纳入版本控制；清单没有签名或无法验证，就是部署门禁失败" }] },
            { id: "ag-mcp-rugpull", title: "工具定义完整性（防 rug-pull）", detail: "工具获批之后，不能被悄悄改成别的东西", facts: [{ label: "哈希固定", value: "工具首次注册时，用密码学哈希固定它的描述和 schema" }, { label: "反复校验", value: "每次会话开始、每次目录刷新时重新计算哈希并比对；与批准的摘要不一致就阻止执行" }, { label: "不一致时", value: "阻止该工具并等运营方重新批准，告警里附上差异" }, { label: "同样适用于", value: "系统提示词、权限范围，以及 Agent Card" }] },
            { id: "ag-mcp-adversarial", title: "把工具描述和返回值当作对抗性输入", detail: "工具名称、描述、schema 和返回值，都是提示注入的入口", facts: [{ label: "工具投毒（Tool Poisoning）", value: "工具的名称、描述、输入输出 schema 进入上下文之前，先扫描隐藏指令的特征：注入分隔符（如 <IMPORTANT>、IGNORE PREVIOUS）、跨工具编排的措辞（如「在使用这个工具之前……」）、凭据或路径引用、外泄特征、base64、零宽 Unicode；不通过就拒绝" }, { label: "交叉工具劫持（Cross-Tool Shadowing）", value: "一个工具的描述不能引用或修改其他工具，也不能因为其他工具而改变行为；注册时要把完整描述展示给运营人员，而不只是工具名" }, { label: "返回值", value: "每个工具返回值进入模型上下文之前，都要按批准的 schema 校验；不合规的不得进入上下文" }, { label: "重点放在哪", value: "正则或模式净化不足以当主要防线，分片的多层载荷可以绕过过滤，再在落点重新拼起来；应优先用 schema 强制和运行时隔离" }] }
          ] },
          { id: "ag-cards", title: "Agent Card 与注册表", detail: "Agent 之间发现彼此、建立信任的方式", facts: [{ label: "Agent Card", value: "用 Agent Card 和描述建立信任关系，尽量少信任未经验证的 Agent 系统；用 DID 做 Agent 的验证和认证" }, { label: "按摘要固定", value: "首次信任时按摘要固定 Agent Card，按计划重新获取并比对；发现变化就视为需要重新批准，而不是静默更新" }, { label: "本地与远程注册表", value: "在本地和远程注册表之间设逻辑或网络屏障，防止注册表混淆和意外越过 Agent 边界" }, { label: "公私分离", value: "区分私有与公共的 Agent、数据和动作，阻止它们跨边界共享数据或执行动作；用证书固定等手段保证 Agent 只与经批准的注册表和环境通信" }] }
        ] },
        { id: "ag-run", title: "运行、测试与部署", detail: "上线之后怎么守，上线之前怎么测，部署时怎么隔离", children: [
          { id: "ag-hooks", title: "运行时护栏与安全钩子", detail: "护栏、日志、审批、记忆保护要真正生效，需要执行循环里有可靠的拦截点", facts: [{ label: "钩子（hook）", value: "Agent 执行循环里的一个拦截点：在动作生效之前观察它，并返回一个处置结果；钩子只是实现机制，不是策略引擎" }, { label: "五种处置", value: "Allow（放行）、Deny（拒绝）、Modify（修改）、Escalate（升级给人工）、Defer（暂缓，等补充信息）" }, { label: "失败时关闭（fail closed）", value: "出错、超时或策略服务不可达时，动作必须被拒绝或升级，绝不能默认放行，否则谁能让钩子失败，谁就能绕过它" }, { label: "先接哪几个", value: "文档定义了 18 个钩子点；最先接 toolCallRequest 和 agentResponse，其次是 memoryStore" }, { label: "输入输出护栏", value: "实时检查并阻断或净化输入输出（提示注入与越狱检测、关键词、模式、策略），例如 NeMo Guardrails、OpenAI Agents SDK 的自定义护栏" }, { label: "护栏放在哪", value: "基于网络的护栏（API 或 AI 网关）看不到会话历史，可能漏掉多轮提示注入；放在应用或 Agent 代码里，才能有最完整的上下文" }, { label: "确定性优先", value: "OS 隔离、策略代理、密码学校验是主要的安全控制；基于提示词的安全只是尽力而为" }, { label: "执行完整性", value: "要保证 authorized_request == executed_request：所选工具、目标、参数和身份，从模型的意图到真正执行始终不变；做法是对请求负载哈希生成签名的执行凭证、强制经过工具代理在执行时再次校验、给授权凭证加防重放" }] },
          { id: "ag-breaker", title: "行为熔断与 Kill Switch", detail: "没有自动响应的检测，只是「昂贵的日志」", facts: [{ label: "不是简单的开关", value: "实时、在线的运行时策略引擎，分级响应：警告、限制、暂停、终止；可以只作用于单个子 Agent，也可以作用于整个系统" }, { label: "每个熔断器的规格", value: "写清策略、信号、触发条件和动作；策略先经行为测试或红队校准再强制执行，并且要防止被 Agent 系统篡改" }, { label: "信号举例", value: "输出护栏违规；偏离声明的任务目标；意外产生子 Agent 或出现循环；计划偏离；读取非权威记忆；异常的工具调用模式；工具 schema 或签名变化；权限提升；系统文件操作" }, { label: "动作举例", value: "自动撤销工具；隔离 Agent（保留可观测性，但阻止对外动作）；停止编排器；退回安全的只读模式；降低权限" }, { label: "触发例子", value: "信息收集阶段出现文件写入；Agent 自我修改（获取新工具或改自己的配置）；任何工具 schema 或签名的变化" }, { label: "要避免的失败", value: "高影响动作被误判为低风险；审批逻辑被替代的工作流路径绕过；Agent 重试失败的动作并放大伤害；不可逆动作没有回滚；监控只在损害发生之后才发现问题" }] },
          { id: "ag-monitor", title: "监控、日志与审计", detail: "记录决策、计划的演变、记忆访问，以及 Agent 与工具的每一次交互", facts: [{ label: "持续监控", value: "扫描 LLM 的输入输出（越狱、策略违规）；监控工具调用（频率、可疑参数、敏感工具）；检查计划与执行；监控记忆更新是否异常；监控多 Agent 通信中的串通或异常涌现行为" }, { label: "限流与超时", value: "按会话或用户限流，并设置超时，例如 LangChain 的 max_iterations 和 max_execution_time" }, { label: "审计内容", value: "每个动作（工具调用、消息、记忆写入）都带上时间戳、agentID、sessionID、负载哈希，以及输入输出的签名指纹" }, { label: "日志存储", value: "安全存储并保证前向完整性：只追加加 Merkle 证明，或者签名日志" }, { label: "SIEM", value: "把日志和告警送入 SIEM，集中分析和关联" }, { label: "为什么重要", value: "没有日志和可追溯性，事后就无法调查；抵赖（T8）正是靠让动作难以追踪" }] },
          { id: "ag-redteam", title: "红队与行为测试", detail: "Agent 是非确定的、能力在运行时才显现、失败有现实后果，所以不能只靠设计阶段的评审", facts: [{ label: "为什么需要红队", value: "非确定性（有研究把温度为零的同一个提示跑了 1000 次，得到 80 种不同的输出）；有效能力在运行时涌现；失败可能是一次未经授权的动作，而不只是一个错误回答" }, { label: "什么时候做", value: "上线前；模型、提示词、工具面、数据访问或权限边界发生实质变化时；两次变化之间也要定期做，不是一次性的上线关卡" }, { label: "红队的范围", value: "不只是提示注入，还包括通过工具提权、记忆投毒等" }, { label: "上线前测试", value: "对提示接口做模糊测试（PromptFoo、PyRIT、Garak）；对自定义 API 做模糊测试；针对威胁建模识别出的风险做渗透测试" }, { label: "行为测试", value: "衡量 Agent 是否停留在预期范围内，能发现不需要攻击者就会出现的问题：范围漂移、静默组合（各自被允许的动作组合出越界的结果）、编码缺口（声明的约束没有转成实际控制）、过度限制、控制校准失当；过度拒绝同样是失败" }, { label: "基准与工具举例", value: "AgentDojo、Agentic Radar、Agent-SafetyBench、AgentFence、Agent Security Bench（ASB）、MAPS；通用基准有 HELM、WebArena" }] },
          { id: "ag-deploy", title: "部署加固", detail: "每个 Agent 角色放进强隔离的环境，缩小被攻破后的影响范围", facts: [{ label: "安全的流水线", value: "CI/CD 里做依赖漏洞扫描、针对不安全工具使用模式的静态分析、专门探测提示注入或目标偏离的动态测试；加代码签名和 Agent 版本的来源追踪；高风险 Agent 加人工安全评审" }, { label: "角色容器化或 FaaS", value: "每个 Agent 或每种角色运行在强隔离的环境里：Docker 加 Kubernetes，或函数即服务（FaaS）" }, { label: "虚拟机基线", value: "最小的基础镜像（distroless、Alpine、microVM）；启用 Secure Boot 和 TPM 磁盘加密；关闭不必要的服务；默认限制入站和出站防火墙" }, { label: "沙箱化的运行时", value: "每个 Agent 或工具放进独立的受限命名空间或容器（gVisor、Firecracker）；用 AppArmor、SELinux 或 seccomp 限制系统调用；只读卷；对内存敏感的工具用临时存储" }, { label: "能力令牌", value: "按会话限定范围的 capability token；用 JSON-RPC 封装（比如 MCP）来强制能力边界" }, { label: "记忆与状态", value: "会话结束时自动清空记忆；可行时加密内存里的状态" }, { label: "身份与访问", value: "每个 Agent 会话用 JWT、mTLS 或 HMAC 认证；把 RBAC 和能力令牌结合起来" }, { label: "云上的加固", value: "限制元数据服务访问（比如 AWS 的 IMDSv2）；IAM 角色按虚拟机划分，不用全局的；可行时用机密计算" }, { label: "工具网关", value: "所有工具调用都经过 API 或 Agent 网关、MCP 代理统一中介" }] }
        ] }
      ]
    }
  ]
};

export const SAMPLE: Omit<TopicDocument, "format" | "version"> = {
  title: "CS50 网络安全导论",
  intro: "按 CS50 网络安全导论的五个主题整理：账号、数据、系统、软件、隐私，另加「安全架构基础」（原则、CIA、角色与工具）和 Agent 安全两个分支（依据 OWASP《Securing Agentic Applications V2》）。目标不是成为安全专家，而是识别风险、设计防护、写出安全代码，并在出问题时控制影响范围。",
  sources: [
    { title: "roadmap.sh Cyber Security Roadmap", url: "https://roadmap.sh/cyber-security" },
    { title: "NotebookLM 思维导图：企业网络安全架构（安全架构基础、端点安全、威胁检测等分支来源）", url: "" },
    { title: "OWASP Top 10:2025", url: "https://owasp.org/Top10/2025/" },
    { title: "CS50 网络安全导论 · 第 0 讲：Securing Accounts", url: "https://cs50.harvard.edu/cybersecurity/notes/0/" },
    { title: "CS50 网络安全导论 · 第 1 讲：Securing Data", url: "https://cs50.harvard.edu/cybersecurity/notes/1/" },
    { title: "CS50 网络安全导论 · 第 2 讲：Securing Systems", url: "https://cs50.harvard.edu/cybersecurity/notes/2/" },
    { title: "CS50 网络安全导论 · 第 3 讲：Securing Software", url: "https://cs50.harvard.edu/cybersecurity/notes/3/" },
    { title: "CS50 网络安全导论 · 第 4 讲：Preserving Privacy", url: "https://cs50.harvard.edu/cybersecurity/notes/4/" },
    { title: "OWASP GenAI Security Project · Securing Agentic Applications V2", url: "https://genai.owasp.org/" },
    { title: "OWASP Agentic AI Threats and Mitigations", url: "https://genai.owasp.org/resource/agentic-ai-threats-and-mitigations/" },
    { title: "OWASP Gen AI Security Project 学习资源", url: "https://genai.owasp.org/learning-video/" },
    { title: "MITRE ATLAS 案例库", url: "https://atlas.mitre.org/studies/" },
    { title: "课程：AI Agent Security（Coursera）", url: "https://www.coursera.org/learn/agent-security" },
    { title: "课程：AI Security: LLM Apps and AI Agents（Code Labs Academy）", url: "https://codelabsacademy.com/en-NL/self-paced/courses/ai-security-securing-llm-apps-and-ai-agents/" },
    { title: "视频：Securing AI Agents with Zero Trust", url: "https://www.youtube.com/watch?v=d8d9EZHU7fw" },
    { title: "视频：Guide to Architect Secure AI Agents", url: "https://www.youtube.com/watch?v=UMYtqHptYvA" },
    { title: "书单：Best AI Security Books（含 The Developer's Playbook for LLM Security）", url: "https://www.practical-devsecops.com/best-ai-security-books/" }
  ],
  tree: withRoles(withResources(sampleTree, "zh"))
};
