import type { CourseDeck, ExamAlert } from '../types/academic';

export const DEMO_COURSE_DECK: CourseDeck = {
  id: 'demo-deck-fina3042',
  fileName: 'Week06_SGD_and_Quant_Factors.pdf',
  courseTitle: 'FINA3042 · 随机梯度优化与量化因子模型',
  discipline: '量化金融 / 机器学习',
  loadedAt: Date.now(),
  slides: [
    {
      pageNumber: 1,
      title: 'Lecture 6: Optimization Under Noisy Financial Signals',
      content:
        'Why standard Batch Gradient Descent struggles on high-frequency cross-sectional return panels. Signal-to-noise ratio (SNR) in empirical asset pricing.',
      keyPoints: [
        '金融截面收益数据的极低信噪比 (SNR) 特征',
        '全批量梯度下降在高维面板数据上的算力与泛化瓶颈'
      ]
    },
    {
      pageNumber: 2,
      title: 'Stochastic Gradient Descent (SGD) & Flat Minima',
      content:
        'Mini-batch gradient noise acts as implicit regularization, escaping sharp minima and improving out-of-sample generalization.',
      keyPoints: [
        'Mini-batch 梯度噪声的隐式正则化效应',
        '跳出尖锐极小值 (Sharp Minima) 收敛至平坦极小值 (Flat Minima)'
      ]
    },
    {
      pageNumber: 3,
      title: 'Multicollinearity & L2 Regularization (Ridge)',
      content:
        'When factor matrix X^T X is ill-conditioned, OLS variance explodes. Adding lambda * I stabilizes the Hessian matrix and shrinks correlated weights.',
      keyPoints: [
        '因子多重共线性导致 X^T X 病态与 OLS 方差爆炸',
        'L2 惩罚项改善 Hessian 矩阵条件数并收缩权重'
      ]
    },
    {
      pageNumber: 4,
      title: 'Out-of-Sample Sharpe Ratio & Backtest Overfitting',
      content:
        'Evaluating factor portfolios using deflated Sharpe ratio rather than in-sample R-squared.',
      keyPoints: [
        '样本内 R² 的欺骗性与回测过拟合陷阱',
        '使用样本外夏普比率 (Out-of-Sample Sharpe Ratio) 评估策略稳健性'
      ]
    },
    {
      pageNumber: 5,
      title: 'Heteroskedasticity & Newey-West Standard Errors',
      content:
        'Volatility clustering violates homoskedastic OLS assumptions. Always apply HAC / Newey-West adjustments in empirical tests.',
      keyPoints: [
        '波动率聚集引发异方差 (Heteroskedasticity)',
        '实证因子检验必须采用 Newey-West (HAC) 稳健标准误'
      ]
    }
  ],
  glossary: [
    {
      id: 'demo-t1',
      term: 'Stochastic Gradient Descent',
      translation: '随机梯度下降 (SGD)',
      definition: '每次仅用一小批随机抽样数据估算梯度并更新参数的优化算法。',
      pronunciationHint: '强口音常把 stochastic 听成 stock-plastic，已注入热词锁定',
      category: '核心算法'
    },
    {
      id: 'demo-t2',
      term: 'Hessian matrix',
      translation: '海森矩阵',
      definition: '目标函数二阶偏导数组成的方阵，用于刻画损失函数局部曲率。',
      pronunciationHint: '常被普通 ASR 误识别为 "has she in" 或 "session"',
      category: '数学推导'
    },
    {
      id: 'demo-t3',
      term: 'Multicollinearity',
      translation: '多重共线性',
      definition: '回归模型中多个解释变量（因子）高度线性相关，导致估计不稳定。',
      category: '计量统计'
    },
    {
      id: 'demo-t4',
      term: 'L2 regularization',
      translation: 'L2 正则化（岭回归惩罚）',
      definition: '在损失函数加入参数平方和惩罚项以抑制过拟合与权重爆炸。',
      category: '核心公式'
    },
    {
      id: 'demo-t5',
      term: 'Heteroskedasticity',
      translation: '异方差性',
      definition: '残差项的方差随观测值或时间变化（如金融市场的波动率聚集）。',
      pronunciationHint: '极长高频术语，盲听 ASR 错率高达 75%',
      category: '计量统计'
    },
    {
      id: 'demo-t6',
      term: 'Newey-West',
      translation: 'Newey-West 稳健标准误',
      definition: '同时修正时间序列自相关与异方差（HAC）的标准误估算方法。',
      pronunciationHint: '容易被听成 "new way west"，课件注入后 100% 锁定',
      category: '实证工具'
    },
    {
      id: 'demo-t7',
      term: 'Sharpe ratio',
      translation: '夏普比率',
      definition: '衡量投资组合每承受一单位总风险所获得的超额回报。',
      category: '绩效指标'
    }
  ]
};

export interface DemoUtterance {
  speaker: 'Professor' | 'Classmate';
  sourceText: string;
  fastDraft: string;
  refinedTranslation: string;
  matchedSlidePage: number;
  matchedTerms: string[];
  examAlert?: ExamAlert;
  culturalNote?: string;
}

export const DEMO_LECTURE_SCRIPT: DemoUtterance[] = [
  {
    speaker: 'Professor',
    sourceText:
      "Morning everyone. Let's pick up where we left off—why does plain Batch Gradient Descent fall apart when we train factor models on noisy equity panels?",
    fastDraft:
      '大家早安。我们接着上次讲，为什么在有噪声的股票面板上训练因子模型时，普通批量梯度下降会失效？',
    refinedTranslation:
      '各位早安，我们承接上节课的脉络：在充满噪声的股票截面面板数据上训练因子模型时，为何标准的全批量梯度下降（Batch GD）往往表现崩盘？',
    matchedSlidePage: 1,
    matchedTerms: ['Stochastic Gradient Descent']
  },
  {
    speaker: 'Professor',
    sourceText:
      "Counterintuitively, the mini-batch noise inside Stochastic Gradient Descent isn't a bug—it kicks our optimizer out of sharp minima into flat basins that generalize far better out of sample.",
    fastDraft:
      '反直觉的是，随机梯度下降里的 mini-batch 噪声不是缺陷，它把优化器踢出尖锐极小值进入更平坦的盆地，在样本外泛化更好。',
    refinedTranslation:
      '反直觉的是，随机梯度下降（SGD）中由小批量抽样引入的梯度噪声并非缺陷，反而起到了“隐式正则化”的作用——它能将参数推离尖锐局部极小值，收敛至平坦盆地，从而显著提升样本外泛化能力。',
    matchedSlidePage: 2,
    matchedTerms: ['Stochastic Gradient Descent']
  },
  {
    speaker: 'Professor',
    sourceText:
      "Now look closely at Slide 3. When your momentum and value factors exhibit severe multicollinearity, the Hessian matrix becomes nearly singular and OLS weights blow up.",
    fastDraft:
      '现在仔细看第 3 页。当你的动量和价值因子呈现严重多重共线性时，海森矩阵变得几乎奇异，OLS 权重爆炸。',
    refinedTranslation:
      '请大家重点看第 3 页幻灯片：当动量因子与价值因子之间存在严重的多重共线性时，海森矩阵（Hessian matrix）会趋近奇异（病态），导致普通最小二乘（OLS）估计出的因子权重剧烈发散。',
    matchedSlidePage: 3,
    matchedTerms: ['Multicollinearity', 'Hessian matrix']
  },
  {
    speaker: 'Professor',
    sourceText:
      "By the way, pause your pens for a second—this derivation isn't fully written on the slide, but you will definitely need to derive the closed-form L2 regularization estimator by matrix calculus on next Thursday's midterm.",
    fastDraft:
      '顺便停笔一秒——这个推导没有完整写在 PPT 上，但下周四期中考试你肯定需要用矩阵微积分推导 L2 正则化闭式解。',
    refinedTranslation:
      '插一句题外话，大家先停一下笔重点记下来：这段推导在 PPT 上并没有写全，但下周四的期中考试**必考**用矩阵求导完整推出 L2 正则化（岭回归）的闭式解。',
    matchedSlidePage: 3,
    matchedTerms: ['L2 regularization'],
    examAlert: {
      level: 'high',
      tag: '隐形考点',
      summary: '下周四期中必考：用矩阵微积分推导 L2 正则化闭式解（PPT 未写全）！'
    },
    culturalNote:
      '教授说 "pause your pens / isn\'t fully written on the slide" 是英美课堂最典型的“口头划重点”信号。'
  },
  {
    speaker: 'Professor',
    sourceText:
      "Don't get fooled by a gorgeous in-sample R-squared. In quantitative finance, if your out-of-sample Sharpe ratio collapses after transaction costs, your alpha is pure data-snooping.",
    fastDraft:
      '别被漂亮的样本内 R 方骗了。在量化金融里，如果你的样本外夏普比率在交易成本后崩塌，你的 alpha 纯属数据窥探。',
    refinedTranslation:
      '千万别被华丽的样本内 R² 迷惑。在量化金融实战中，一旦扣除交易成本后样本外夏普比率（Out-of-Sample Sharpe Ratio）大幅跳水，所谓的超额收益就纯粹是数据窥探（过度拟合）的假象。',
    matchedSlidePage: 4,
    matchedTerms: ['Sharpe ratio']
  },
  {
    speaker: 'Professor',
    sourceText:
      "Finally, before we wrap up Problem Set 3—remember it's due this Friday at 11:59 PM on Canvas. Because of volatility clustering and heteroskedasticity, anyone reporting raw OLS t-stats without Newey-West standard errors will lose 30 percent immediately.",
    fastDraft:
      '最后，在结束作业 3 之前——记住本周五晚上 11:59 在 Canvas 截止。因为波动率聚集和异方差，任何人报告原始 OLS t 统计量而没用 Newey-West 标准误会立刻扣 30%。',
    refinedTranslation:
      '最后强调一下 Problem Set 3 的要求：截止时间是本周五 23:59（Canvas 提交）。由于金融数据存在波动率聚集与异方差性（Heteroskedasticity），实证部分若直接汇报普通 OLS 的 t 统计量而未采用 Newey-West 稳健标准误，将直接扣除 30% 分数。',
    matchedSlidePage: 5,
    matchedTerms: ['Heteroskedasticity', 'Newey-West'],
    examAlert: {
      level: 'high',
      tag: '作业/DDL',
      summary: 'Problem Set 3 本周五 23:59 Canvas 截止，未用 Newey-West 标准误直接扣 30%！'
    }
  }
];
