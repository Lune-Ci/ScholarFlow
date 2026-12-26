import type { GlossaryTerm } from '../types/academic';

export type FacultyId =
  | 'econ_biz'
  | 'eng_it'
  | 'law_policy'
  | 'env_earth'
  | 'sci_med'
  | 'arts_hum';

export interface FacultyGroup {
  id: FacultyId;
  label: string;
}

export interface DisciplineTermSeed {
  en: string;
  fr: string;
  zh: string;
  definition: string;
  pronunciationHint?: string;
}

export interface DisciplinePack {
  id: string;
  faculty: FacultyId;
  name: string;
  enName: string;
  keywords: string[];
  terms: DisciplineTermSeed[];
}

export const FACULTY_GROUPS: FacultyGroup[] = [
  { id: 'econ_biz', label: '经管金融' },
  { id: 'eng_it', label: '信息工科' },
  { id: 'law_policy', label: '法政社科' },
  { id: 'env_earth', label: '环境能源' },
  { id: 'sci_med', label: '理学生医' },
  { id: 'arts_hum', label: '艺术人文' }
];

export const DISCIPLINE_PACKS: DisciplinePack[] = [
  // ==================== 1. 经管金融学部 ====================
  {
    id: 'economics',
    faculty: 'econ_biz',
    name: '宏观/微观经济学',
    enName: 'Economics',
    keywords: ['经济', '微观', '宏观', '博弈论', 'economie', 'economics'],
    terms: [
      { en: 'negative externality', fr: 'externalité négative', zh: '负外部性', definition: '经济活动对第三方产生未通过价格补偿的成本。' },
      { en: 'Pigouvian tax', fr: 'taxe pigouvienne', zh: '庇古税', definition: '纠正负外部性的矫正性税收（如碳税）。' },
      { en: 'Pareto optimality', fr: 'optimum de Pareto', zh: '帕累托最优', definition: '无法在不损害他人的前提下改善任一方境况的资源配置状态。' },
      { en: 'market failure', fr: 'défaillance de marché', zh: '市场失灵', definition: '自由市场无法有效配置资源的情形（外部性、信息不对称等）。' },
      { en: 'marginal cost', fr: 'coût marginal', zh: '边际成本', definition: '每多生产一单位产出增加的总成本增量。' },
      { en: 'price elasticity', fr: 'élasticité-prix', zh: '价格弹性', definition: '需求量或供给量对价格变动百分比的敏感度。' }
    ]
  },
  {
    id: 'digital_economy',
    faculty: 'econ_biz',
    name: '数字经济与平台',
    enName: 'Digital Economy',
    keywords: ['数字经济', '平台经济', '互联网经济', '数据要素', 'digital', 'numérique'],
    terms: [
      { en: 'network effects', fr: 'effets de réseau', zh: '网络效应', definition: '平台或产品价值随用户规模扩大而递增的机制（含双边跨边效应）。' },
      { en: 'two-sided market', fr: 'marché biface', zh: '双边市场', definition: '平台连接两组相互依赖用户的市场结构（如外卖平台、支付网络）。' },
      { en: 'algorithmic pricing', fr: 'tarification algorithmique', zh: '算法定价', definition: '基于实时供需与用户画像动态调整商品价格的自动化策略。' },
      { en: 'data governance', fr: 'gouvernance des données', zh: '数据治理', definition: '围绕数据产权、跨境流动、隐私合规与共享流通的制度体系。' },
      { en: 'digital sovereignty', fr: 'souveraineté numérique', zh: '数字主权', definition: '国家或区域（如欧盟）对数据基础设施、云服务与 AI 规则的自主控制力。' },
      { en: 'platform antitrust', fr: 'régulation des plateformes (DMA/DSA)', zh: '平台反垄断规制', definition: '针对超大型数字守门人平台滥用支配地位的监管框架（如欧盟 DMA/DSA）。' }
    ]
  },
  {
    id: 'finance',
    faculty: 'econ_biz',
    name: '金融与量化',
    enName: 'Finance & Quant',
    keywords: ['金融', '量化', '资产定价', '投资', '衍生品', 'finance'],
    terms: [
      { en: 'Sharpe ratio', fr: 'ratio de Sharpe', zh: '夏普比率', definition: '衡量每单位总波动风险获得的超额回报。' },
      { en: 'green bond', fr: 'obligation verte', zh: '绿色债券', definition: '募集资金专项用于低碳或可持续项目的固定收益工具。' },
      { en: 'ESG investing', fr: 'investissement responsable (ISR)', zh: 'ESG 责任投资', definition: '结合环境、社会与公司治理维度的投资框架，法语称 ISR。' },
      { en: 'arbitrage pricing', fr: 'évaluation par arbitrage', zh: '无套利定价', definition: '基于无风险套利不存在推导金融资产理论价格的原则。' },
      { en: 'value at risk', fr: 'valeur à risque (VaR)', zh: '在险价值 (VaR)', definition: '特定置信度与持有期内的最大潜在投资损失。' }
    ]
  },
  {
    id: 'accounting',
    faculty: 'econ_biz',
    name: '会计与审计',
    enName: 'Accounting & Audit',
    keywords: ['会计', '审计', '财报', '税务', 'comptabilité', 'audit'],
    terms: [
      { en: 'IFRS standards', fr: 'normes IFRS', zh: '国际财务报告准则 (IFRS)', definition: '全球广泛采用的上市公司统一财务会计披露准则。' },
      { en: 'EBITDA', fr: 'excédent brut d’exploitation (EBE)', zh: '息税折旧摊销前利润', definition: '衡量企业核心经营现金创造力的指标，法国财报常对应 EBE。' },
      { en: 'balance sheet', fr: 'bilan comptable', zh: '资产负债表', definition: '反映特定时点企业资产、负债与所有者权益结构的报表。' },
      { en: 'working capital', fr: 'besoin en fonds de roulement (BFR)', zh: '营运资金需求', definition: '企业日常经营周转所需垫付的流动资金，法语简称 BFR。' },
      { en: 'internal control', fr: 'contrôle interne', zh: '内部控制', definition: '企业防范财务舞弊、保障合规与资产安全的治理机制。' }
    ]
  },
  {
    id: 'business_mgmt',
    faculty: 'econ_biz',
    name: '企业管理与战略',
    enName: 'Strategy & Management',
    keywords: ['商科', '管理', '战略', '市场营销', '供应链', 'gestion', 'marketing'],
    terms: [
      { en: 'competitive advantage', fr: 'avantage concurrentiel', zh: '竞争优势', definition: '企业持续创造高于竞争对手价值的护城河能力。' },
      { en: 'supply chain resilience', fr: 'résilience de la chaîne logistique', zh: '供应链韧性', definition: '面对外部冲击快速恢复供应连续性的能力。' },
      { en: 'stakeholder theory', fr: 'théorie des parties prenantes', zh: '利益相关者理论', definition: '兼顾股东、员工、客户、社区与环境多方诉求的治理观。' },
      { en: 'corporate social responsibility', fr: 'responsabilité sociétale des entreprises (RSE)', zh: '企业社会责任 (RSE)', definition: '企业将环境与社会目标融入商业运营的治理实践。' },
      { en: 'circular economy', fr: 'économie circulaire', zh: '循环经济', definition: '以资源减量、复用与闭环再生为核心的商业模式。' }
    ]
  },
  {
    id: 'intl_trade',
    faculty: 'econ_biz',
    name: '国际贸易与全球化',
    enName: 'International Trade',
    keywords: ['国贸', '贸易', '关税', '跨境', 'commerce international'],
    terms: [
      { en: 'comparative advantage', fr: 'avantage comparatif', zh: '比较优势', definition: '国家专注生产机会成本相对更低产品并开展贸易获益的经典理论。' },
      { en: 'carbon border adjustment (CBAM)', fr: 'mécanisme d’ajustement carbone aux frontières (MACF)', zh: '碳边境调节机制 (CBAM/MACF)', definition: '欧盟对高碳进口商品征收碳关税的贸易政策，法语简称 MACF。' },
      { en: 'global value chain', fr: 'chaîne de valeur mondiale', zh: '全球价值链 (GVC)', definition: '产品设计、制造、装配到分销跨国分布的协作网络。' },
      { en: 'non-tariff barrier', fr: 'barrière non tarifaire', zh: '非关税壁垒', definition: '以配额、技术标准、环保认证等形式限制进口的贸易措施。' }
    ]
  },

  // ==================== 2. 信息、电子与工科学部 ====================
  {
    id: 'cs_ai',
    faculty: 'eng_it',
    name: '计算机与人工智能',
    enName: 'CS & AI',
    keywords: ['计算机', '人工智能', '软件', '算法', '大模型', 'informatique', 'ia'],
    terms: [
      { en: 'stochastic gradient descent', fr: 'descente de gradient stochastique', zh: '随机梯度下降 (SGD)', definition: '基于小批量样本迭代估计梯度更新参数的优化算法。' },
      { en: 'attention mechanism', fr: "mécanisme d'attention", zh: '注意力机制', definition: 'Transformer 模型动态加权序列全局依赖的核心模块。' },
      { en: 'overfitting and regularization', fr: 'surapprentissage et régularisation', zh: '过拟合与正则化', definition: '防止模型记忆训练噪声并提升泛化能力的约束技术。' },
      { en: 'asymptotic complexity', fr: 'complexité asymptotique', zh: '渐近复杂度 (Big-O)', definition: '描述算法运行时间或空间随输入规模增长的上界。' },
      { en: 'distributed consensus', fr: 'consensus distribué', zh: '分布式共识', definition: '多节点在异步网络和故障下达成一致状态的算法协议。' }
    ]
  },
  {
    id: 'ee_telecom',
    faculty: 'eng_it',
    name: '电子工程与通信',
    enName: 'EE & Telecom',
    keywords: ['电子', '通信', '信号处理', '射频', '无线', '5g', '6g', 'électronique', 'télécommunications'],
    terms: [
      { en: 'signal-to-noise ratio', fr: 'rapport signal sur bruit (RSB)', zh: '信噪比 (SNR / RSB)', definition: '有用信号功率与背景噪声功率之比，衡量信道质量核心指标。' },
      { en: 'orthogonal frequency-division multiplexing', fr: 'multiplexage par répartition orthogonale de la fréquence (OFDM)', zh: '正交频分复用 (OFDM)', definition: '4G/5G 与 Wi-Fi 核心多载波调制技术，抗多径衰落。' },
      { en: 'Fourier transform', fr: 'transformée de Fourier', zh: '傅里叶变换', definition: '将时域信号分解为不同频率分量频谱的数学工具。' },
      { en: 'impedance matching', fr: "adaptation d'impédance", zh: '阻抗匹配', definition: '使信号源与负载阻抗共轭匹配以最大化功率传输并消除反射。' },
      { en: 'channel capacity', fr: 'capacité de canal (Shannon)', zh: '香农信道容量', definition: '给定带宽与信噪比下无差错传输的理论最大信息速率。' },
      { en: 'beamforming / MIMO', fr: 'formation de faisceaux / MIMO', zh: '波束成形与多天线技术', definition: '利用天线阵列定向增强接收信号与空间复用容量的关键通信技术。' }
    ]
  },
  {
    id: 'semiconductor',
    faculty: 'eng_it',
    name: '半导体与微电子',
    enName: 'Semiconductors & VLSI',
    keywords: ['芯片', '半导体', '集成电路', '微电子', 'mosfet', 'vlsi', 'microélectronique'],
    terms: [
      { en: 'MOSFET threshold voltage', fr: 'tension de seuil MOSFET', zh: 'MOSFET 阈值电压', definition: '使场效应晶体管形成导电沟道所需的最小栅极电压。' },
      { en: 'photolithography', fr: 'photolithographie', zh: '光刻工艺', definition: '利用深紫外或极紫外光将掩模版电路图形转移至晶圆的核心制程。' },
      { en: 'bandgap energy', fr: 'largeur de bande interdite', zh: '禁带宽度', definition: '半导体价带顶与导带底之间的能量差，决定器件导电与耐压特性。' },
      { en: 'CMOS inverter', fr: 'inverseur CMOS', zh: 'CMOS 反相器', definition: '由 PMOS 与 NMOS 互补构成的数字集成电路最基本逻辑单元。' },
      { en: 'clock skew and jitter', fr: 'gigue et décalage d’horloge', zh: '时钟抖动与偏斜', definition: '高速数字芯片中时钟信号到达不同寄存器的时间偏差与随机波动。' }
    ]
  },
  {
    id: 'data_science',
    faculty: 'eng_it',
    name: '数据科学与商业分析',
    enName: 'Data Science',
    keywords: ['数据科学', '商业分析', '数据分析', '机器学习', 'data'],
    terms: [
      { en: 'causal inference', fr: 'inférence causale', zh: '因果推断', definition: '区分相关性与真实因果效应的统计与实证方法体系。' },
      { en: 'feature engineering', fr: 'ingénierie des caractéristiques', zh: '特征工程', definition: '从原始数据构造高信息量表征以提升预测模型性能的过程。' },
      { en: 'cross-validation', fr: 'validation croisée', zh: '交叉验证', definition: '通过反复切分训练与验证折客观评估模型泛化误差的方法。' },
      { en: 'precision-recall tradeoff', fr: 'compromis précision-rappel', zh: '精确率与召回率权衡', definition: '在不平衡分类问题中平衡误报率与漏报率的评估准则。' }
    ]
  },
  {
    id: 'mech_robotics',
    faculty: 'eng_it',
    name: '机械、控制与机器人',
    enName: 'Mechanical & Robotics',
    keywords: ['机械', '自动化', '控制', '机器人', '自动驾驶', 'mécanique', 'robotique'],
    terms: [
      { en: 'PID controller', fr: 'régulateur PID', zh: '比例-积分-微分控制器', definition: '工业自动化最经典的闭环反馈控制律。' },
      { en: 'kinematics and dynamics', fr: 'cinématique et dynamique', zh: '运动学与动力学', definition: '分别描述机器人几何位姿运动规律与受力/力矩关系的力学分支。' },
      { en: 'finite element analysis', fr: 'méthode des éléments finis (MEF)', zh: '有限元分析 (FEA / MEF)', definition: '离散网格数值求解结构应力、形变与传热场的工程仿真方法。' },
      { en: 'Kalman filter / SLAM', fr: 'filtre de Kalman / SLAM', zh: '卡尔曼滤波与同步定位建图', definition: '机器人融合多传感器噪声观测实现实时状态估计的核心算法。' }
    ]
  },
  {
    id: 'civil_transport',
    faculty: 'eng_it',
    name: '土木、交通与航空',
    enName: 'Civil & Aerospace',
    keywords: ['土木', '结构', '交通', '航空', '流体', 'génie civil', 'aéronautique'],
    terms: [
      { en: 'structural load', fr: 'charge structurelle', zh: '结构荷载', definition: '作用在建筑或桥梁承重构件上的恒载、活载、风载与地震力。' },
      { en: 'fluid dynamics (Navier-Stokes)', fr: 'mécanique des fluides', zh: '流体力学', definition: '研究液体与气体流动规律、层流湍流与空气动力学阻力的学科。' },
      { en: 'geotechnical engineering', fr: 'génie géotechnique', zh: '岩土工程', definition: '研究地基土体力学性质、边坡稳定与地下隧道支护的土木分支。' },
      { en: 'multimodal transport', fr: 'transport multimodal', zh: '多式联运 / 综合交通', definition: '整合铁路、公路、航运与城市轨道的高效低碳运输体系。' }
    ]
  },

  // ==================== 3. 法政与社科学部 ====================
  {
    id: 'public_policy',
    faculty: 'law_policy',
    name: '公共政策与治理',
    enName: 'Public Policy',
    keywords: ['公共政策', '公共管理', '治理', '巴政', 'politiques publiques', 'mpa'],
    terms: [
      { en: 'public good', fr: 'bien public', zh: '公共物品', definition: '非竞争且非排他、容易产生搭便车问题的社会共有资源。' },
      { en: 'regulatory capture', fr: 'capture réglementaire', zh: '监管俘获', definition: '监管者被既得利益集团影响而偏离公共利益的现象。' },
      { en: 'policy instrument', fr: "instrument d'action publique", zh: '公共政策工具', definition: '政府达成治理目标的规制、财政税收、补贴与引导手段。' },
      { en: 'multi-level governance', fr: 'gouvernance multi-niveaux', zh: '多层级治理', definition: '超国家组织（如欧盟）、中央与地方政府协同治理结构。' },
      { en: 'social acceptability', fr: 'acceptabilité sociale', zh: '社会可接受度', definition: '公众对公共政策（尤其是环保税或社保改革）的认同与配合度。' },
      { en: 'impact evaluation', fr: "évaluation d'impact", zh: '政策影响评估', definition: '基于实证因果方法量化公共政策真实净效果的评估框架。' }
    ]
  },
  {
    id: 'law',
    faculty: 'law_policy',
    name: '法学与国际商法',
    enName: 'Law & Legal Studies',
    keywords: ['法学', '法律', '国际法', '商法', '欧盟法', 'droit'],
    terms: [
      { en: 'case law / jurisprudence', fr: 'jurisprudence', zh: '判例法 / 司法判例', definition: '法院裁判积累形成的法律解释规则与先例体系。' },
      { en: 'precautionary principle', fr: 'principe de précaution', zh: '风险预防原则', definition: '面对严重不可逆风险时即便科学尚存不确定性仍应提前防控的原则。' },
      { en: 'due diligence', fr: 'devoir de vigilance', zh: '尽职调查 / 审慎义务', definition: '企业排查并防范供应链人权与环境风险的法定义务。' },
      { en: 'intellectual property', fr: 'propriété intellectuelle', zh: '知识产权', definition: '涵盖专利、著作权、商标与商业秘密的法定专有权利。' },
      { en: 'arbitration clause', fr: "clause compromissoire / d'arbitrage", zh: '仲裁条款', definition: '国际商事合同中约定争议提交仲裁庭裁决的条款。' }
    ]
  },
  {
    id: 'intl_relations',
    faculty: 'law_policy',
    name: '政治学与国际关系',
    enName: 'Political Science & IR',
    keywords: ['政治', '国际关系', '外交', '地缘', 'sciences politiques', 'relations internationales'],
    terms: [
      { en: 'geopolitics', fr: 'géopolitique', zh: '地缘政治', definition: '地理格局、能源通道与大国战略博弈交织的国际政治分析。' },
      { en: 'multilateralism', fr: 'multilatéralisme', zh: '多边主义', definition: '多国通过国际条约与机制协同应对气候、贸易与安全议题的原则。' },
      { en: 'sovereignty', fr: 'souveraineté', zh: '国家主权', definition: '国家对内最高管辖权与对外独立自主权的核心国际法概念。' },
      { en: 'soft power', fr: 'puissance douce (soft power)', zh: '软实力', definition: '依靠文化、制度吸引力与价值观而非军事强制产生的影响力。' }
    ]
  },
  {
    id: 'sociology',
    faculty: 'law_policy',
    name: '社会学与人类学',
    enName: 'Sociology & Anthropology',
    keywords: ['社会学', '人类学', '文化研究', 'sociologie', 'anthropologie'],
    terms: [
      { en: 'social capital / habitus', fr: 'capital social et habitus', zh: '社会资本与惯习', definition: '布迪厄核心社会学概念，指社会关系网络及内化的阶层行为倾向。' },
      { en: 'social stratification', fr: 'stratification sociale', zh: '社会分层', definition: '基于财富、教育与地位形成的层级化社会不平等结构。' },
      { en: 'ethnography', fr: 'ethnographie', zh: '民族志 / 田野调查法', definition: '研究者深入社区进行长期参与式观察的质性研究方法。' },
      { en: 'welfare state', fr: 'État-providence', zh: '福利国家', definition: '通过社会保障与税收再分配提供基本公民福祉的体制。' }
    ]
  },
  {
    id: 'psych_edu',
    faculty: 'law_policy',
    name: '心理学与教育学',
    enName: 'Psychology & Education',
    keywords: ['心理', '教育', '认知', '行为', 'psychologie', 'éducation'],
    terms: [
      { en: 'cognitive bias', fr: 'biais cognitif', zh: '认知偏差', definition: '人类在信息处理与决策时系统性偏离理性判断的心理倾向。' },
      { en: 'behavioral nudge', fr: 'incitation comportementale (nudge)', zh: '行为助推', definition: '不依赖强制禁令而通过优化选择架构引导更优行为的机制。' },
      { en: 'pedagogy', fr: 'pédagogie', zh: '教学法 / 教育学方法', definition: '关于知识传授、课程设计与学习者激励的理论与实践。' },
      { en: 'working memory', fr: 'mémoire de travail', zh: '工作记忆', definition: '大脑短时暂存并实时加工复杂信息的认知系统。' }
    ]
  },
  {
    id: 'media_comm',
    faculty: 'law_policy',
    name: '新闻传播与新媒体',
    enName: 'Media & Communication',
    keywords: ['传媒', '新闻', '传播', '公关', '广告', 'communication', 'médias'],
    terms: [
      { en: 'agenda-setting', fr: "fonction d'agenda", zh: '议程设置', definition: '媒体通过报道权重决定公众关注哪些公共议题的传播理论。' },
      { en: 'echo chamber', fr: "chambre d'écho", zh: '回音室效应', definition: '算法与同质社交强化既有观点、隔离异见的传播现象。' },
      { en: 'discourse analysis', fr: 'analyse du discours', zh: '话语分析', definition: '剖析文本、媒介叙事背后意识形态与权力关系的质性方法。' },
      { en: 'public sphere', fr: 'espace public', zh: '公共领域', definition: '哈贝马斯提出公民自由讨论公共事务形成舆论的社会空间。' }
    ]
  },

  // ==================== 4. 环境、地球与能源学部 ====================
  {
    id: 'environment',
    faculty: 'env_earth',
    name: '环境科学与生态',
    enName: 'Environment & Ecology',
    keywords: ['环境', '生态', '污染', '生物多样性', 'environnement', 'écologie'],
    terms: [
      { en: 'ecological transition', fr: 'transition écologique', zh: '生态转型', definition: '经济社会向低碳、循环与生态可持续演进的系统转型。' },
      { en: 'biodiversity loss', fr: 'érosion de la biodiversité', zh: '生物多样性丧失', definition: '生态系统物种丰富度与生境完整性持续退化。' },
      { en: 'life cycle assessment', fr: 'analyse du cycle de vie (ACV)', zh: '生命周期评估 (LCA / ACV)', definition: '量化产品从摇篮到坟墓全过程环境足迹的方法。' },
      { en: 'ecosystem services', fr: 'services écosystémiques', zh: '生态系统服务', definition: '自然系统为人类提供的水源涵养、授粉、固碳等生态福祉。' },
      { en: 'planetary boundaries', fr: 'limites planétaires', zh: '地球生态边界', definition: '维持地球系统稳定可安全运行的九大生态临界阈值。' }
    ]
  },
  {
    id: 'climate_carbon',
    faculty: 'env_earth',
    name: '气候变化与双碳',
    enName: 'Climate & Carbon Policy',
    keywords: ['气候', '碳中和', '碳定价', '双碳', '减排', 'climat', 'carbone'],
    terms: [
      { en: 'greenhouse gas emissions', fr: 'émissions de gaz à effet de serre (GES)', zh: '温室气体排放 (GES)', definition: '引发全球变暖的温室气体排放，法语课堂极高频简称 GES。', pronunciationHint: '法语常直接念缩写 G-E-S' },
      { en: 'carbon pricing / ETS', fr: 'tarification du carbone / SEQE', zh: '碳定价 / 碳交易体系', definition: '通过碳税或碳排放权交易市场（EU ETS / SEQE）定价外部性。' },
      { en: 'marginal abatement cost', fr: "coût marginal d'abattement", zh: '边际减排成本', definition: '每额外减排一吨二氧化碳当量所需的边际经济成本。' },
      { en: 'mitigation and adaptation', fr: 'atténuation et adaptation', zh: '气候减缓与适应', definition: '源头控排减缓变暖与提升社会基础设施抗气候冲击韧性。' },
      { en: 'carbon neutrality / net-zero', fr: 'neutralité carbone', zh: '碳中和 / 净零排放', definition: '人为排放与碳汇吸收或碳移除实现净零平衡。' }
    ]
  },
  {
    id: 'energy_eng',
    faculty: 'env_earth',
    name: '能源与新能源工程',
    enName: 'Energy & Renewables',
    keywords: ['能源', '光伏', '风电', '电力', '储能', '核能', 'énergie'],
    terms: [
      { en: 'renewable energy grid', fr: 'réseau électrique renouvelable', zh: '可再生能源电网', definition: '消纳高比例风光波动电源并集成储能调峰的电力系统。' },
      { en: 'energy efficiency', fr: 'efficacité énergétique', zh: '能源效率 / 能效', definition: '以更少一次能源投入获得同等产出或服务的能力。' },
      { en: 'carbon capture and storage', fr: 'captage et stockage du carbone (CSC)', zh: '碳捕集与封存 (CCS / CSC)', definition: '从工业排放源捕集 CO₂ 并永久封存于地下地质构造的技术。' },
      { en: 'levelized cost of energy (LCOE)', fr: 'coût actualisé de l’énergie (LCOE)', zh: '平准化度电成本', definition: '跨技术比较光伏、风电、核电全生命周期单位发电成本的指标。' }
    ]
  },
  {
    id: 'geo_agri',
    faculty: 'env_earth',
    name: '地理、地球与农食',
    enName: 'Geo & Food Systems',
    keywords: ['地理', 'gis', '地球', '地质', '农业', '食品', 'géographie', 'agronomie'],
    terms: [
      { en: 'geographic information system (GIS)', fr: "système d'information géographique (SIG)", zh: '地理信息系统 (GIS / SIG)', definition: '采集、分析与可视化空间地理数据的技术系统，法语简称 SIG。' },
      { en: 'food security', fr: 'sécurité alimentaire', zh: '粮食安全 / 食品安全', definition: '确保所有人群持续获得充足、营养且安全食物的系统能力。' },
      { en: 'agroecology', fr: 'agroécologie', zh: '生态农业学', definition: '将生态学原理应用于农业生产以减少化肥依赖并保护土壤的学科。' },
      { en: 'remote sensing', fr: 'télédétection', zh: '遥感技术', definition: '利用卫星或机载传感器远距离监测地表植被、气候与土地利用变化。' }
    ]
  },

  // ==================== 5. 理学、生命与医药学部 ====================
  {
    id: 'math_stats',
    faculty: 'sci_med',
    name: '数学与计量统计',
    enName: 'Math & Econometrics',
    keywords: ['数学', '统计', '计量', '概率', '微积分', 'mathématiques', 'économétrie'],
    terms: [
      { en: 'multicollinearity', fr: 'multicolinéarité', zh: '多重共线性', definition: '回归自变量高度线性相关导致参数估计方差膨胀。' },
      { en: 'heteroskedasticity', fr: 'hétéroscédasticité', zh: '异方差性', definition: '残差方差随观测值变化，实证需采用稳健标准误。' },
      { en: 'ordinary least squares', fr: 'moindres carrés ordinaires (MCO)', zh: '普通最小二乘法 (OLS / MCO)', definition: '最小化残差平方和的经典回归估计量，法语简称 MCO。' },
      { en: 'instrumental variable', fr: 'variable instrumentale', zh: '工具变量 (IV)', definition: '解决内生性偏误识别因果关系的核心计量方法。' },
      { en: 'difference-in-differences', fr: 'doubles différences (DiD)', zh: '双重差分法 (DiD)', definition: '政策评估最常用的准实验因果识别模型。' },
      { en: 'Hessian matrix', fr: 'matrice hessienne', zh: '海森矩阵', definition: '二阶偏导数方阵，刻画优化问题局部曲率与凹凸性。' }
    ]
  },
  {
    id: 'physics',
    faculty: 'sci_med',
    name: '物理学与天文',
    enName: 'Physics',
    keywords: ['物理', '量子', '热力学', '光学', '天文', 'physique'],
    terms: [
      { en: 'thermodynamics and entropy', fr: 'thermodynamique et entropie', zh: '热力学与熵', definition: '刻画能量转换守恒与孤立系统无序度不可逆增长的物理定律。' },
      { en: 'quantum superposition', fr: 'superposition quantique', zh: '量子叠加态', definition: '量子系统在测量前同时处于多个本征态线性组合的现象。' },
      { en: 'electromagnetism', fr: 'électromagnétisme', zh: '电磁学', definition: '由麦克斯韦方程组统一描述电场、磁场与电磁波传播的理论。' },
      { en: 'eigenvalue and eigenvector', fr: 'valeur propre et vecteur propre', zh: '特征值与特征向量', definition: '线性算符或量子力学算符作用后仅发生伸缩不变方向的本征量。' }
    ]
  },
  {
    id: 'chem_materials',
    faculty: 'sci_med',
    name: '化学与材料科学',
    enName: 'Chemistry & Materials',
    keywords: ['化学', '材料', '化工', '高分子', '催化', 'chimie', 'matériaux'],
    terms: [
      { en: 'catalysis and reaction kinetics', fr: 'catalyse et cinétique chimique', zh: '催化与反应动力学', definition: '研究降低活化能加速化学反应路径及速率规律的分支。' },
      { en: 'polymer composite', fr: 'matériau composite polymère', zh: '高分子复合材料', definition: '由基体聚合物与增强纤维复合而成的高比强度材料。' },
      { en: 'electrochemistry', fr: 'électrochimie', zh: '电化学', definition: '研究化学能与电能相互转化（如锂电池、电解水制氢）的学科。' },
      { en: 'spectroscopy', fr: 'spectroscopie', zh: '光谱分析', definition: '通过物质吸收或发射电磁辐射特征谱线解析分子结构的技术。' }
    ]
  },
  {
    id: 'bio_life',
    faculty: 'sci_med',
    name: '生物与生命科学',
    enName: 'Biology & Life Sciences',
    keywords: ['生物', '生命科学', '基因', '细胞', '神经', 'biologie'],
    terms: [
      { en: 'gene expression', fr: 'expression génique', zh: '基因表达', definition: '遗传信息经转录翻译合成功能 RNA 或蛋白质的调控过程。' },
      { en: 'epigenetics', fr: 'épigénétique', zh: '表观遗传学', definition: '不改变 DNA 序列但可遗传影响基因活性的修饰机制。' },
      { en: 'homeostasis', fr: 'homéostasie', zh: '内环境稳态', definition: '生物体通过负反馈维持体内理化指标动态平衡的能力。' },
      { en: 'CRISPR gene editing', fr: 'édition génomique CRISPR', zh: 'CRISPR 基因编辑', definition: '精准靶向切割并改写特定 DNA 序列的分子生物学工具。' }
    ]
  },
  {
    id: 'bioinformatics',
    faculty: 'sci_med',
    name: '生物信息与计算生物',
    enName: 'Bioinformatics',
    keywords: ['生信', '生物信息', '基因组', '单细胞', '蛋白质', 'bio-informatique'],
    terms: [
      { en: 'sequence alignment', fr: 'alignement de séquences', zh: '序列比对', definition: '比较 DNA/RNA 或蛋白质序列相似性与同源进化关系的算法。' },
      { en: 'single-cell RNA-seq', fr: 'séquençage ARN unicellulaire', zh: '单细胞转录组测序', definition: '在单细胞分辨率下定量全基因组表达谱的前沿组学技术。' },
      { en: 'protein folding', fr: 'repliement des protéines', zh: '蛋白质折叠', definition: '氨基酸线性多肽链折叠形成具有生物活性三维构象的过程。' },
      { en: 'differential expression', fr: 'expression différentielle', zh: '差异表达分析', definition: '统计识别不同实验条件下显著上调或下调基因的分析方法。' }
    ]
  },
  {
    id: 'medicine_ph',
    faculty: 'sci_med',
    name: '医学、药学与公卫',
    enName: 'Medicine & Public Health',
    keywords: ['医学', '临床', '药学', '公共卫生', '流行病', 'médecine', 'santé publique'],
    terms: [
      { en: 'epidemiology', fr: 'épidémiologie', zh: '流行病学', definition: '研究人群中疾病分布规律、危险因素与防控策略的学科。' },
      { en: 'randomized controlled trial', fr: 'essai contrôlé randomisé (ECR)', zh: '随机对照试验 (RCT)', definition: '评估临床药物或干预疗效的最高级别实证研究设计。' },
      { en: 'pharmacokinetics', fr: 'pharmacocinétique', zh: '药代动力学 (ADME)', definition: '研究药物在体内的吸收、分布、代谢与排泄动态过程。' },
      { en: 'immunotherapy', fr: 'immunothérapie', zh: '免疫疗法', definition: '调动或增强患者自身免疫系统靶向清除病变细胞的治疗策略。' }
    ]
  },

  // ==================== 6. 人文、艺术与建筑学部 ====================
  {
    id: 'arch_urban',
    faculty: 'arts_hum',
    name: '建筑与城市规划',
    enName: 'Architecture & Urbanism',
    keywords: ['建筑', '城规', '城市规划', '景观', 'architecture', 'urbanisme'],
    terms: [
      { en: 'urban planning', fr: 'urbanisme et aménagement du territoire', zh: '城市规划与国土整治', definition: '统筹空间布局、交通网络、住房与公共绿地的综合规划学科。' },
      { en: 'bioclimatic architecture', fr: 'architecture bioclimatique', zh: '生物气候/生态建筑', definition: '顺应当地日照风向气候特征实现被动式节能的建筑设计理念。' },
      { en: 'gentrification', fr: 'gentrification', zh: '绅士化 / 城市中产阶层化', definition: '老旧街区更新后地价上涨导致原低收入居民外迁的社会空间过程。' },
      { en: 'transit-oriented development', fr: 'urbanisme orienté vers le rail (TOD)', zh: '公交导向型开发 (TOD)', definition: '围绕轨道交通枢纽高密度混合布局商业与居住的城市模式。' }
    ]
  },
  {
    id: 'design_ux',
    faculty: 'arts_hum',
    name: '工业与交互设计 (UX)',
    enName: 'Design & HCI',
    keywords: ['设计', '交互', '产品设计', '工业设计', 'hci', 'ux', 'design'],
    terms: [
      { en: 'affordance', fr: 'affordance', zh: '可供性 / 直观功能提示', definition: '产品或界面外观自然向用户暗示其操作方式的设计属性。' },
      { en: 'usability testing', fr: "test d'utilisabilité", zh: '可用性测试', definition: '通过真实用户任务观察发现交互瓶颈与体验痛点的评估方法。' },
      { en: 'ergonomics', fr: 'ergonomie', zh: '人机工程学', definition: '优化工具、系统与人类生理/认知特性匹配度的交叉学科。' },
      { en: 'eco-design', fr: 'éco-conception', zh: '生态设计 / 可持续设计', definition: '在产品设计源头即纳入可拆解、低能耗与可回收全生命周期考量。' }
    ]
  },
  {
    id: 'arts_film',
    faculty: 'arts_hum',
    name: '艺术史、电影与策展',
    enName: 'Art History & Film',
    keywords: ['艺术', '电影', '美术', '策展', '奢侈品', '时尚', 'art', 'cinéma'],
    terms: [
      { en: 'aesthetics and semiotics', fr: 'esthétique et sémiotique', zh: '美学与符号学', definition: '研究审美感知规律及图像、影像符号意义建构的理论学科。' },
      { en: 'mise-en-scène', fr: 'mise en scène', zh: '场面调度', definition: '导演对布景、光影、构图与演员走位的综合视觉编排。' },
      { en: 'curatorial practice', fr: 'commissariat d’exposition', zh: '策展实践', definition: '围绕主题策划展览叙事、空间动线与艺术品阐释的专业工作。' },
      { en: 'avant-garde', fr: 'avant-garde', zh: '先锋派', definition: '打破传统规范、探索实验性艺术语言与观念的创作流派。' }
    ]
  },
  {
    id: 'philosophy',
    faculty: 'arts_hum',
    name: '哲学与科技伦理',
    enName: 'Philosophy & Ethics',
    keywords: ['哲学', '伦理', '逻辑', 'ai伦理', 'philosophie', 'éthique'],
    terms: [
      { en: 'epistemology', fr: 'épistémologie', zh: '认识论 / 知识论', definition: '探究知识来源、科学方法正当性与真理标准的哲学核心分支。' },
      { en: 'phenomenology', fr: 'phénoménologie', zh: '现象学', definition: '立足第一人称意识经验结构分析世界呈现方式的现代哲学传统。' },
      { en: 'utilitarianism vs deontology', fr: 'utilitarisme et déontologie', zh: '功利主义与义务论', definition: '伦理学两大核心框架：以结果福祉最大化 vs 以道德原则本身为准绳。' },
      { en: 'intergenerational justice', fr: 'justice intergénérationnelle', zh: '代际正义', definition: '探讨当代人对子孙后代生态与资源权益所负伦理义务的哲学议题。' }
    ]
  },
  {
    id: 'history_heritage',
    faculty: 'arts_hum',
    name: '历史与文化遗产',
    enName: 'History & Heritage',
    keywords: ['历史', '考古', '遗产', '博物馆', 'histoire', 'patrimoine'],
    terms: [
      { en: 'historiography', fr: 'historiographie', zh: '史学史 / 历史编纂学', definition: '研究不同时代历史书写方法、视角演变与史料批判的学科。' },
      { en: 'primary source', fr: 'source primaire', zh: '一手史料', definition: '历史事件发生当时直接留存的档案、信件、实物或证词。' },
      { en: 'heritage conservation', fr: 'conservation du patrimoine', zh: '文化遗产保护', definition: '对物质与非物质文化遗产进行修复、记录与活化传承的体系。' }
    ]
  },
  {
    id: 'linguistics_lit',
    faculty: 'arts_hum',
    name: '语言学、翻译与文学',
    enName: 'Linguistics & Literature',
    keywords: ['语言', '翻译', '文学', '法语文学', '对外汉语', 'linguistique', 'littérature'],
    terms: [
      { en: 'pragmatics and semantics', fr: 'pragmatique et sémantique', zh: '语用学与语义学', definition: '分别研究真实语境中的言外之意与词句本身字面意义的语言学分支。' },
      { en: 'syntax and morphology', fr: 'syntaxe et morphologie', zh: '句法学与形态学', definition: '研究句子结构组合规律与词根词缀构词规则的核心学科。' },
      { en: 'intertextuality', fr: 'intertextualité', zh: '互文性', definition: '文学文本之间通过引用、戏仿或呼应形成的意义对话网络。' },
      { en: 'register and tone', fr: 'registre de langue', zh: '语域与语体风格', definition: '根据交际对象与正式场合选用书面雅语、标准语或口语的层级体系。' }
    ]
  }
];

function pickSeedTerm(seed: DisciplineTermSeed, lang: string): string {
  if (lang === 'fr') return seed.fr;
  if (lang === 'zh-CN' || lang === 'zh') return seed.zh;
  return seed.en;
}

export function buildTermsFromDisciplines(
  selectedIds: string[],
  sourceLang: string,
  targetLang: string = 'zh-CN'
): GlossaryTerm[] {
  const seen = new Set<string>();
  const result: GlossaryTerm[] = [];

  for (const id of selectedIds) {
    const pack = DISCIPLINE_PACKS.find((p) => p.id === id);
    if (!pack) continue;

    for (let i = 0; i < pack.terms.length; i++) {
      const seed = pack.terms[i];
      const primaryTerm = pickSeedTerm(seed, sourceLang === 'auto' ? 'en' : sourceLang);
      const translatedTerm = pickSeedTerm(seed, targetLang);
      const key = primaryTerm.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);

      const extraRefs: string[] = [];
      if (sourceLang !== 'en' && targetLang !== 'en') extraRefs.push(`EN: ${seed.en}`);
      if (sourceLang !== 'fr' && targetLang !== 'fr') extraRefs.push(`FR: ${seed.fr}`);
      if (sourceLang !== 'zh-CN' && targetLang !== 'zh-CN') extraRefs.push(`ZH: ${seed.zh}`);

      result.push({
        id: `disc-${pack.id}-${i}`,
        term: primaryTerm,
        translation: translatedTerm,
        definition:
          extraRefs.length > 0
            ? `${seed.definition}（${extraRefs.join(' · ')}）`
            : seed.definition,
        pronunciationHint: seed.pronunciationHint,
        category: pack.name
      });
    }
  }

  return result;
}
