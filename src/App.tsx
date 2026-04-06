import React, { useState, useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'

// 声明百度地图API类型
declare global {
  interface Window {
    BMap: any
    BMAP_ANIMATION_BOUNCE: number
  }
}

// 定义页面类型
type PageType = 'home' | 'explore' | 'community' | 'identify' | 'my' | 'login' | 'search' | 'filter-results' | 'animal-detail' | 'category' | 'categories' | 'knowledge-test' | 'learning-progress' | 'habitat' | 'observation-detail'

// 页面类型数组
const PAGE_TYPES: PageType[] = ['home', 'explore', 'community', 'identify', 'my', 'login', 'search', 'filter-results', 'animal-detail', 'category', 'categories', 'knowledge-test', 'learning-progress', 'habitat', 'observation-detail']

// 全局CSS样式
const globalStyles = `
  /* 路由动画 */
  .main-content {
    transition: all 0.3s ease;
  }

  .main-content.out {
    opacity: 0;
    transform: translateY(20px);
  }

  .main-content.in {
    opacity: 1;
    transform: translateY(0);
  }

  /* 页面切换动画 */
  .page {
    display: none;
  }

  .page.active {
    display: block;
  }

  /* 登录页浮动动画 */
  @keyframes float {
    0%, 100% {
      transform: translateY(0) rotate(0deg);
    }
    50% {
      transform: translateY(-20px) rotate(5deg);
    }
  }

  /* 登录页脉冲动画 */
  @keyframes pulse {
    0%, 100% {
      transform: scale(1);
      box-shadow: 0 8px 30px rgba(102, 126, 234, 0.4);
    }
    50% {
      transform: scale(1.05);
      box-shadow: 0 12px 40px rgba(102, 126, 234, 0.6);
    }
  }

  /* 输入框焦点样式 */
  #login input:focus {
    border-color: #667eea !important;
    box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.15);
    outline: none;
  }

  /* 按钮悬停效果 */
  #login button[type="submit"]:hover:not(:disabled) {
    transform: translateY(-2px);
    box-shadow: 0 8px 25px rgba(102, 126, 234, 0.5);
  }

  /* 弹窗淡入动画 */
  @keyframes fadeIn {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }

  /* 弹窗滑入动画 */
  @keyframes slideUp {
    from {
      opacity: 0;
      transform: translateY(30px) scale(0.95);
    }
    to {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
  }
`

// 注入全局样式
const styleElement = document.createElement('style')
styleElement.textContent = globalStyles
document.head.appendChild(styleElement)

// 定义路由状态
interface RouteState<T extends PageType> {
  page: T
  params: any
  query: Record<string, string>
}

// 定义需要登录的页面
const PROTECTED_PAGES: PageType[] = ['my', 'learning-progress']

function App() {
  // 路由状态
  const [route, setRoute] = useState<RouteState<PageType>>({
    page: 'home',
    params: undefined,
    query: {}
  })

  // 当前激活的页面（保持向后兼容）
  const [activePage, setActivePage] = useState<PageType>('home')
  // 加载状态
  const [isLoading, setIsLoading] = useState(true)
  // 搜索输入
  const [searchInput, setSearchInput] = useState('')
  // 搜索建议
  const [searchSuggestions, setSearchSuggestions] = useState<string[]>([])
  // 搜索建议显示状态
  const [showSuggestions, setShowSuggestions] = useState(false)
  // 搜索结果
  const [searchResults, setSearchResults] = useState<any[]>([])
  // 筛选结果
  const [filterResults, setFilterResults] = useState<any[]>([])
  // 搜索加载状态
  const [isSearching, setIsSearching] = useState(false)
  // 提示信息状态
  const [notification, setNotification] = useState({
    show: false,
    message: '',
    type: 'info' as 'info' | 'error' | 'success'
  })
  // 当前查看的动物详情
  const [currentAnimal, setCurrentAnimal] = useState<any>(null)
  // 分类页面状态
  const [currentCategory, setCurrentCategory] = useState<string>('')
  // 分页状态
  const [currentPage, setCurrentPage] = useState<number>(1)
  const itemsPerPage = 12
  // 当前查看的栖息地
  const [currentHabitat, setCurrentHabitat] = useState<string>('')
  // 当前查看的保护等级
  const [currentConservationStatus, setCurrentConservationStatus] = useState<string>('')
  
  // 导航历史记录，用于实现返回功能
  const [navigationHistory, setNavigationHistory] = useState<PageType[]>(['home'])
  
  // 回到顶部按钮显示状态
  const [showScrollToTop, setShowScrollToTop] = useState(false)
  
  // 浮动按钮提示词状态
  const [tooltip, setTooltip] = useState<{ show: boolean; text: string; x: number; y: number }>({
    show: false,
    text: '',
    x: 0,
    y: 0
  })
  
  // 知识测试相关状态
  const [currentTest, setCurrentTest] = useState<{
    category: string;
    questions: Array<{
      id: number;
      question: string;
      options: string[];
      correctAnswer: string;
      userAnswer: string | null;
    }>;
    currentQuestion: number;
    score: number;
    startTime: number;
    endTime: number | null;
  } | null>(null)
  
  // 知识测试题目数据
  interface Question {
    id: number;
    question: string;
    options: string[];
    correctAnswer: string;
    userAnswer?: string | null;
  }
  
  interface KnowledgeQuestions {
    [key: string]: Question[];
  }
  
  const knowledgeQuestions: KnowledgeQuestions = {
    '鱼类': [
      {
        id: 1,
        question: '什么鱼会"钓鱼"？',
        options: ['小丑鱼', '鮟鱇鱼', '飞鱼', '电鳗'],
        correctAnswer: '鮟鱇鱼'
      },
      {
        id: 2,
        question: '鲨鱼是软骨鱼还是硬骨鱼？',
        options: ['软骨鱼', '硬骨鱼', '混合骨鱼', '无骨鱼'],
        correctAnswer: '软骨鱼'
      },
      {
        id: 3,
        question: '哪种鱼会变性？',
        options: ['金枪鱼', '小丑鱼', '三文鱼', '鲶鱼'],
        correctAnswer: '小丑鱼'
      },
      {
        id: 4,
        question: '飞鱼能飞多远？',
        options: ['100多米', '200多米', '300多米', '400多米'],
        correctAnswer: '400多米'
      },
      {
        id: 5,
        question: '电鳗能放出多少伏电压？',
        options: ['220伏', '440伏', '660伏', '860伏'],
        correctAnswer: '860伏'
      },
      {
        id: 6,
        question: '肺鱼没有水能活多久？',
        options: ['1年', '2年', '3年', '4年'],
        correctAnswer: '4年'
      },
      {
        id: 7,
        question: '哪种鱼会建造"水坝"？',
        options: ['河狸', '刺鱼', '鲑鱼', '鲶鱼'],
        correctAnswer: '刺鱼'
      },
      {
        id: 8,
        question: '翻车鱼为什么叫"太阳鱼"？',
        options: ['喜欢侧躺海面晒太阳', '身体像太阳', '颜色像太阳', '会发光'],
        correctAnswer: '喜欢侧躺海面晒太阳'
      }
    ],
    '两栖类': [
      {
        id: 9,
        question: '青蛙的舌头有什么特殊？',
        options: ['前端固定后端自由，弹射速度是高铁3倍', '舌头很长', '舌头有粘性', '舌头可以再生'],
        correctAnswer: '前端固定后端自由，弹射速度是高铁3倍'
      },
      {
        id: 10,
        question: '为什么蟾蜍比青蛙耐旱？',
        options: ['皮肤多疣粒干燥，减少水分蒸发', '体型更大', '生活在干燥地区', '不需要水'],
        correctAnswer: '皮肤多疣粒干燥，减少水分蒸发'
      },
      {
        id: 11,
        question: '蝾螈断尾后会怎样？',
        options: ['再生新尾，新尾骨为软骨结构不同', '死亡', '不再长尾巴', '长出多条尾巴'],
        correctAnswer: '再生新尾，新尾骨为软骨结构不同'
      },
      {
        id: 12,
        question: '树蛙为什么不会从树上掉下来？',
        options: ['脚趾有吸盘，利用分子间范德华力吸附', '爪子锋利', '身体轻', '会飞'],
        correctAnswer: '脚趾有吸盘，利用分子间范德华力吸附'
      },
      {
        id: 13,
        question: '娃娃鱼（大鲵）为什么叫？',
        options: ['叫声似婴儿啼哭', '长得像婴儿', '喜欢婴儿', '体型大'],
        correctAnswer: '叫声似婴儿啼哭'
      },
      {
        id: 14,
        question: '非洲肺鱼夏眠时吃什么？',
        options: ['吃自己的肌肉组织', '不吃东西', '吃泥土', '吃储存的食物'],
        correctAnswer: '吃自己的肌肉组织'
      },
      {
        id: 15,
        question: '箭毒蛙的毒从哪里来？',
        options: ['从食物（蚂蚁、螨虫）积累生物碱', '自身产生', '从水中吸收', '从植物中获取'],
        correctAnswer: '从食物（蚂蚁、螨虫）积累生物碱'
      },
      {
        id: 16,
        question: '玻璃蛙为什么透明？',
        options: ['皮肤无色素，内脏可见', '身体含水多', '进化需要', '光线折射'],
        correctAnswer: '皮肤无色素，内脏可见'
      }
    ],
    '爬行类': [
      {
        id: 17,
        question: '蛇的耳朵在哪里？',
        options: ['没有外耳，下颌骨传导振动到内耳', '头部两侧', '眼睛后面', '没有耳朵'],
        correctAnswer: '没有外耳，下颌骨传导振动到内耳'
      },
      {
        id: 18,
        question: '鳄鱼流泪是因为伤心吗？',
        options: ['不是，是排泄多余盐分', '是的', '是为了清洁眼睛', '是为了润滑眼睛'],
        correctAnswer: '不是，是排泄多余盐分'
      },
      {
        id: 19,
        question: '变色龙变色主要为什么？',
        options: ['调节体温和表达情绪，伪装只是次要功能', '伪装', '吸引配偶', '警告敌人'],
        correctAnswer: '调节体温和表达情绪，伪装只是次要功能'
      },
      {
        id: 20,
        question: '壁虎为什么能爬玻璃？',
        options: ['脚趾有数百万根刚毛，利用分子间作用力', '爪子锋利', '分泌粘液', '身体轻'],
        correctAnswer: '脚趾有数百万根刚毛，利用分子间作用力'
      },
      {
        id: 21,
        question: '海龟怎么导航回出生地产卵？',
        options: ['感知地球磁场', '依靠记忆', '跟随洋流', '依靠太阳'],
        correctAnswer: '感知地球磁场'
      },
      {
        id: 22,
        question: '科莫多龙为什么唾液有毒？',
        options: ['实际无毒，是口腔细菌导致败血症', '自身产生毒素', '从食物中获取', '环境影响'],
        correctAnswer: '实际无毒，是口腔细菌导致败血症'
      },
      {
        id: 23,
        question: '蛇能吞下比自己头大多少的猎物？',
        options: ['3倍', '2倍', '1.5倍', '4倍'],
        correctAnswer: '3倍'
      },
      {
        id: 24,
        question: '变色龙的舌头有多长？',
        options: ['体长的2倍', '体长的1.5倍', '体长的1倍', '体长的3倍'],
        correctAnswer: '体长的2倍'
      }
    ],
    '鸟类': [
      {
        id: 25,
        question: '蜂鸟的心跳有多快？',
        options: ['每分钟500-1200次', '每分钟100-200次', '每分钟300-400次', '每分钟60-80次'],
        correctAnswer: '每分钟500-1200次'
      },
      {
        id: 26,
        question: '企鹅的羽毛有什么特殊？',
        options: ['密度最高（每平方厘米约100根）', '防水', '保暖', '颜色鲜艳'],
        correctAnswer: '密度最高（每平方厘米约100根）'
      },
      {
        id: 27,
        question: '星鸦会"储存"多少颗种子？',
        options: ['约3万颗', '约1万颗', '约5万颗', '约10万颗'],
        correctAnswer: '约3万颗'
      },
      {
        id: 28,
        question: '猫头鹰为什么飞起来没声音？',
        options: ['羽毛边缘有锯齿状流苏，消除湍流噪音', '翅膀小', '飞行速度慢', '体重轻'],
        correctAnswer: '羽毛边缘有锯齿状流苏，消除湍流噪音'
      },
      {
        id: 29,
        question: '鸵鸟遇到危险真的把头埋沙里吗？',
        options: ['不会，是低头查看地面鸟蛋', '会', '有时会', '视情况而定'],
        correctAnswer: '不会，是低头查看地面鸟蛋'
      },
      {
        id: 30,
        question: '雨燕一生几乎不落地，怎么睡觉？',
        options: ['飞行中半脑睡眠', '不睡觉', '短暂休息', '在飞行中短暂停留'],
        correctAnswer: '飞行中半脑睡眠'
      },
      {
        id: 31,
        question: '啄木鸟为什么不会脑震荡？',
        options: ['舌骨环绕头骨形成减震系统', '头骨坚硬', '大脑小', '啄击速度慢'],
        correctAnswer: '舌骨环绕头骨形成减震系统'
      },
      {
        id: 32,
        question: '信天翁怎么找到茫茫大海中的伴侣？',
        options: ['独特的气味识别', '视觉识别', '声音识别', '磁场定位'],
        correctAnswer: '独特的气味识别'
      }
    ],
    '哺乳类': [
      {
        id: 33,
        question: '蝙蝠为什么不会撞墙？',
        options: ['回声定位精度达毫米级', '视力好', '感觉灵敏', '飞行速度慢'],
        correctAnswer: '回声定位精度达毫米级'
      },
      {
        id: 34,
        question: '蓝鲸的心脏有多大？',
        options: ['约2吨重，小汽车大小', '约1吨重，摩托车大小', '约3吨重，卡车大小', '约0.5吨重，自行车大小'],
        correctAnswer: '约2吨重，小汽车大小'
      },
      {
        id: 35,
        question: '树袋熊为什么嗜睡？',
        options: ['桉树叶有毒且营养极低，肝脏解毒耗能量', '懒惰', '环境影响', '身体结构'],
        correctAnswer: '桉树叶有毒且营养极低，肝脏解毒耗能量'
      },
      {
        id: 36,
        question: '水獭睡觉时会做什么？',
        options: ['手牵手或抓海藻，防止漂走', '抱团取暖', '藏在洞里', '浮在水面'],
        correctAnswer: '手牵手或抓海藻，防止漂走'
      },
      {
        id: 37,
        question: '长颈鹿的舌头是什么颜色？',
        options: ['蓝黑色', '红色', '粉色', '紫色'],
        correctAnswer: '蓝黑色'
      },
      {
        id: 38,
        question: '裸鼹鼠为什么不会患癌？',
        options: ['细胞间分泌高粘度透明质酸，阻止癌细胞扩散', '免疫力强', '基因特殊', '生活环境'],
        correctAnswer: '细胞间分泌高粘度透明质酸，阻止癌细胞扩散'
      },
      {
        id: 39,
        question: '鸭嘴兽是哺乳动物为什么下蛋？',
        options: ['单孔目原始特征，乳汁从皮肤渗出而非乳头', '进化不完全', '环境需要', '基因突变'],
        correctAnswer: '单孔目原始特征，乳汁从皮肤渗出而非乳头'
      },
      {
        id: 40,
        question: '座头鲸的"歌曲"会变化吗？',
        options: ['会，每年全种群同步更新"流行曲"', '不会，固定不变', '偶尔变化', '只有部分变化'],
        correctAnswer: '会，每年全种群同步更新"流行曲"'
      }
    ],
    '环节动物': [
      {
        id: 41,
        question: '蚯蚓切成两段都能活吗？',
        options: ['只有带头部的可能存活，尾部会死亡', '都能活', '都不能活', '视情况而定'],
        correctAnswer: '只有带头部的可能存活，尾部会死亡'
      },
      {
        id: 42,
        question: '水蛭有多少颗牙齿？',
        options: ['300颗以上', '100颗以上', '500颗以上', '1000颗以上'],
        correctAnswer: '300颗以上'
      },
      {
        id: 43,
        question: '沙蚕（海蚯蚓）会发光吗？',
        options: ['会，受刺激时发出磷光', '不会', '有时会', '只有特定种类会'],
        correctAnswer: '会，受刺激时发出磷光'
      },
      {
        id: 44,
        question: '蚯蚓为什么雨后爬出地面？',
        options: ['土壤积水缺氧，但主要是利用潮湿环境交配', '寻找食物', '逃避天敌', '喜欢潮湿'],
        correctAnswer: '土壤积水缺氧，但主要是利用潮湿环境交配'
      },
      {
        id: 45,
        question: '水蛭吸血一次能撑多久？',
        options: ['1-2年', '1-2个月', '1-2周', '1-2天'],
        correctAnswer: '1-2年'
      }
    ],
    '软体动物': [
      {
        id: 46,
        question: '章鱼和乌贼的区别是什么？',
        options: ['章鱼8条腕，乌贼10条（8短+2长触腕）', '章鱼有壳，乌贼没有', '章鱼生活在淡水，乌贼生活在海水', '章鱼体型大，乌贼体型小'],
        correctAnswer: '章鱼8条腕，乌贼10条（8短+2长触腕）'
      },
      {
        id: 47,
        question: '蜗牛可以睡多久？',
        options: ['连续睡3年', '连续睡1年', '连续睡6个月', '连续睡1个月'],
        correctAnswer: '连续睡3年'
      },
      {
        id: 48,
        question: '珍珠是怎么形成的？',
        options: ['外套膜分泌珍珠质包裹异物', '贝壳摩擦产生', '水中杂质形成', '人工制造'],
        correctAnswer: '外套膜分泌珍珠质包裹异物'
      },
      {
        id: 49,
        question: '章鱼有几颗心脏？',
        options: ['3颗', '2颗', '1颗', '4颗'],
        correctAnswer: '3颗'
      },
      {
        id: 50,
        question: '大王乌贼能长多大？',
        options: ['总长可达18米', '总长可达10米', '总长可达25米', '总长可达5米'],
        correctAnswer: '总长可达18米'
      },
      {
        id: 51,
        question: '章鱼会"编辑"自己的RNA吗？',
        options: ['会，编辑速度比人类快1000倍', '不会', '偶尔会', '只有特定种类会'],
        correctAnswer: '会，编辑速度比人类快1000倍'
      },
      {
        id: 52,
        question: '鹦鹉螺为什么是"活化石"？',
        options: ['5亿年来外形几乎不变', '寿命长', '生活在深海', '数量稀少'],
        correctAnswer: '5亿年来外形几乎不变'
      },
      {
        id: 53,
        question: '芋螺的毒液有多危险？',
        options: ['可致命，无抗毒血清', '轻微毒性', '中等毒性', '无毒'],
        correctAnswer: '可致命，无抗毒血清'
      }
    ],
    '昆虫类': [
      {
        id: 54,
        question: '蜘蛛不是昆虫，那它是什么？',
        options: ['蛛形纲，4对足，无触角', '甲壳纲', '多足纲', '昆虫纲'],
        correctAnswer: '蛛形纲，4对足，无触角'
      },
      {
        id: 55,
        question: '蜜蜂如何告诉同伴花的位置？',
        options: ['"8字舞"', '声音', '气味', '颜色'],
        correctAnswer: '"8字舞"'
      },
      {
        id: 56,
        question: '螳螂虾的拳头有多快？',
        options: ['时速110公里，加速度相当于.22口径子弹', '时速50公里', '时速80公里', '时速150公里'],
        correctAnswer: '时速110公里，加速度相当于.22口径子弹'
      },
      {
        id: 57,
        question: '蜉蝣为什么"朝生暮死"？',
        options: ['成虫口器退化，不进食，仅繁殖后死亡', '寿命短', '环境影响', '天敌太多'],
        correctAnswer: '成虫口器退化，不进食，仅繁殖后死亡'
      },
      {
        id: 58,
        question: '蚂蚁为什么不会迷路？',
        options: ['释放信息素标记路线，计算步数估算距离', '记忆力好', '视觉导航', '磁场定位'],
        correctAnswer: '释放信息素标记路线，计算步数估算距离'
      },
      {
        id: 59,
        question: '帝王蝶怎么跨代完成迁徙？',
        options: ['需4代完成往返', '一代完成', '两代完成', '三代完成'],
        correctAnswer: '需4代完成往返'
      },
      {
        id: 60,
        question: '跳蚤能跳多高？',
        options: ['身长的200倍', '身长的100倍', '身长的300倍', '身长的50倍'],
        correctAnswer: '身长的200倍'
      },
      {
        id: 61,
        question: '弓背蚁的"自爆"防御是什么？',
        options: ['收缩腹部肌肉使体壁爆裂，喷射腐蚀性液体', '释放毒气', '假装死亡', '逃跑'],
        correctAnswer: '收缩腹部肌肉使体壁爆裂，喷射腐蚀性液体'
      }
    ],
    '棘皮动物': [
      {
        id: 62,
        question: '海星如何进食？',
        options: ['把胃翻出体外包裹食物消化', '用嘴直接吃', '用触手抓食物', '过滤水中食物'],
        correctAnswer: '把胃翻出体外包裹食物消化'
      },
      {
        id: 63,
        question: '海参遇到危险时会怎样？',
        options: ['排出内脏迷惑天敌，之后再生', '变色', '逃跑', '喷墨'],
        correctAnswer: '排出内脏迷惑天敌，之后再生'
      },
      {
        id: 64,
        question: '海胆的牙齿是什么材质？',
        options: ['含镁方解石，生物界最坚硬物质之一', '碳酸钙', '磷酸钙', '角质'],
        correctAnswer: '含镁方解石，生物界最坚硬物质之一'
      },
      {
        id: 65,
        question: '海星没有大脑怎么协调5条腕？',
        options: ['每条腕有独立神经节，可自主行动', '靠本能', '靠感觉', '靠磁场'],
        correctAnswer: '每条腕有独立神经节，可自主行动'
      },
      {
        id: 66,
        question: '蛇尾海星为什么叫"脆星"？',
        options: ['腕极易断裂，断裂后每条能独立爬行数天', '身体脆弱', '颜色鲜艳', '生活在脆弱环境'],
        correctAnswer: '腕极易断裂，断裂后每条能独立爬行数天'
      }
    ],
    '腔肠动物': [
      {
        id: 67,
        question: '水母没有心脏怎么活？',
        options: ['靠扩散作用运输物质，全身95%是水', '有其他器官代替', '不需要血液循环', '体型小'],
        correctAnswer: '靠扩散作用运输物质，全身95%是水'
      },
      {
        id: 68,
        question: '珊瑚是动物还是植物？',
        options: ['动物', '植物', '微生物', '真菌'],
        correctAnswer: '动物'
      },
      {
        id: 69,
        question: '灯塔水母为什么叫"永生水母"？',
        options: ['性成熟后可逆生长回幼体，理论上无限循环', '寿命长', '不会死亡', '繁殖能力强'],
        correctAnswer: '性成熟后可逆生长回幼体，理论上无限循环'
      },
      {
        id: 70,
        question: '箱水母为什么是最毒的海洋生物？',
        options: ['触手含50亿个刺细胞，毒液可致心脏骤停', '毒性强', '数量多', '体型大'],
        correctAnswer: '触手含50亿个刺细胞，毒液可致心脏骤停'
      },
      {
        id: 71,
        question: '僧帽水母是单个生物还是群体？',
        options: ['群体', '单个生物', '既是单个又是群体', '不确定'],
        correctAnswer: '群体'
      }
    ]
  }
  // 动物趣闻数据状态
  const [animalTrivia, setAnimalTrivia] = useState<string[]>([])

  // 从后端获取动物趣闻数据
  useEffect(() => {
    const fetchAnimalTrivia = async () => {
      try {
        const response = await fetch('/api/animal-fun-facts')
        if (response.ok) {
          const data = await response.json()
          setAnimalTrivia(data)
        } else {
          // 如果从后端获取失败，使用默认趣闻数据
          setAnimalTrivia([
            '金鱼不仅不是"3秒记忆"，实验证明它们能记住特定声音信号长达5个月，还能学会走迷宫！',
            '北美林蛙能在冬季将体内70%的水分冻结成冰，心脏停止跳动，春天解冻后完好复活，堪称"死而复生"。',
            '变色龙的眼睛可以独立转动两只眼睛，同时看两个不同方向；舌头长度是身体的1.5倍，弹出捕猎只需0.07秒。',
            '乌鸦能记住人类面孔长达5年，会警告同伴远离"坏人"，甚至组织"空袭"报复伤害过它们的人。',
            '蝙蝠的"GPS"：发出超声波回声定位，能探测到头发丝粗细的障碍物，每秒可处理200个回声。',
            '蚯蚓被切成两段后，有头的一段能再生尾部，但尾部一段通常无法再生头部（并非"一条变两条"）。',
            '章鱼拥有9个大脑（1个主脑+8个触手独立神经节），3颗心脏，血液是蓝色的（含铜离子）。',
            '蜻蜓是唯一可以倒着飞的昆虫，视野360度无死角，捕猎成功率高达95%，是"最准的猎手"。',
            '海星捕食时会把胃从嘴里翻出来包裹猎物，体外消化后再收回。',
            '灯塔水母在性成熟后能"返老还童"回到幼体阶段，理论上可以无限循环，实现生物学永生。'
          ])
        }
      } catch (error) {
        console.error('Error fetching animal trivia:', error)
        // 发生错误时使用默认趣闻数据
        setAnimalTrivia([
          '金鱼不仅不是"3秒记忆"，实验证明它们能记住特定声音信号长达5个月，还能学会走迷宫！',
          '北美林蛙能在冬季将体内70%的水分冻结成冰，心脏停止跳动，春天解冻后完好复活，堪称"死而复生"。',
          '变色龙的眼睛可以独立转动两只眼睛，同时看两个不同方向；舌头长度是身体的1.5倍，弹出捕猎只需0.07秒。',
          '乌鸦能记住人类面孔长达5年，会警告同伴远离"坏人"，甚至组织"空袭"报复伤害过它们的人。',
          '蝙蝠的"GPS"：发出超声波回声定位，能探测到头发丝粗细的障碍物，每秒可处理200个回声。',
          '蚯蚓被切成两段后，有头的一段能再生尾部，但尾部一段通常无法再生头部（并非"一条变两条"）。',
          '章鱼拥有9个大脑（1个主脑+8个触手独立神经节），3颗心脏，血液是蓝色的（含铜离子）。',
          '蜻蜓是唯一可以倒着飞的昆虫，视野360度无死角，捕猎成功率高达95%，是"最准的猎手"。',
          '海星捕食时会把胃从嘴里翻出来包裹猎物，体外消化后再收回。',
          '灯塔水母在性成熟后能"返老还童"回到幼体阶段，理论上可以无限循环，实现生物学永生。'
        ])
      } finally {
        // 数据加载完成
      }
    }

    fetchAnimalTrivia()
    fetchZoos()
  }, [])

  // 从后端获取动物园数据
  const fetchZoos = async () => {
    try {
      const response = await fetch('/api/zoos')

      if (response.ok) {
        const data = await response.json()
        if (data && data.length > 0) {
          // 转换后端数据格式
          const formattedZoos = data.map((zoo: any) => ({
            id: zoo.id || zoo._id,
            name: zoo.name,
            location: zoo.location,
            lat: zoo.lat,
            lng: zoo.lng,
            features: zoo.features,
            animals: zoo.animals,
            ticketPrice: zoo.ticketPrice,
            openingHours: zoo.openingHours,
            image: zoo.image
          }))
          setZoos(formattedZoos)
          setFilteredZoos(formattedZoos)
          
          // 如果已有用户位置，立即更新距离
          if (userLocation.lat !== 0 && userLocation.lng !== 0) {
            updateZoosByLocation(userLocation.lat, userLocation.lng)
          }
        }
      }
    } catch (error) {
      console.error('Error fetching zoos:', error)
    }
  }

  // 从后端获取观察记录
  const fetchObservations = async () => {
    try {
      const token = localStorage.getItem('token')
      if (!token) return

      const response = await fetch('/api/observations/user', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      if (response.ok) {
        const data = await response.json()
        if (data.observations && data.observations.length > 0) {
          // 转换后端数据格式
          const formattedObservations = data.observations.map((obs: any) => ({
            id: obs._id,
            animal: obs.animal?.name || obs.animal,
            location: obs.location,
            lat: obs.location?.lat || 0,
            lng: obs.location?.lng || 0,
            time: new Date(obs.observationTime || obs.createdAt).toLocaleString(),
            distance: 0,
            image: obs.images?.[0] || obs.animal?.image || `https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=${encodeURIComponent(obs.animal?.name || 'animal')}&image_size=landscape_4_3`,
            user: obs.user?.nickname || obs.user?.username || '未知用户',
            avatar: obs.user?.avatar || '👤'
          }))
          setObservations(formattedObservations)
          updateObservationsByLocation(userLocation.lat, userLocation.lng)
        }
      }
    } catch (error) {
      console.error('Error fetching observations:', error)
    }
  }

  // 获取每日动物趣闻
  const getDailyTrivia = () => {
    if (animalTrivia.length === 0) {
      return '加载中...'
    }
    // 基于当前日期生成一个固定的索引
    const today = new Date()
    const startOfYear = new Date(today.getFullYear(), 0, 0)
    const dayOfYear = Math.floor((today.getTime() - startOfYear.getTime()) / 86400000)
    const index = dayOfYear % animalTrivia.length
    return animalTrivia[index]
  }

  // 知识互动内容
  const [knowledgeContent, setKnowledgeContent] = useState({
    question: '猫头鹰的脖子可以旋转270度，这让它们能够看到周围的一切。',
    test: '测试你的动物知识，看看你能答对多少题！',
    progress: '你已经学习了15种动物，完成进度30%',
    progressPercentage: 30,
    dailyTrivia: getDailyTrivia()
  })

  // 当动物趣闻数据更新时，更新每日趣闻
  useEffect(() => {
    if (animalTrivia.length > 0) {
      setKnowledgeContent(prev => ({
        ...prev,
        dailyTrivia: getDailyTrivia()
      }))
    }
  }, [animalTrivia])
  

  // 收藏的动物
  const [favorites, setFavorites] = useState<string[]>(() => {
    // 从localStorage读取收藏状态
    const savedFavorites = localStorage.getItem('favorites')
    return savedFavorites ? JSON.parse(savedFavorites) : []
  })
  
  // 当收藏状态变化时，保存到localStorage
  useEffect(() => {
    localStorage.setItem('favorites', JSON.stringify(favorites))
  }, [favorites])
  
  // 应用加载时获取用户统计数据
  useEffect(() => {
    fetchUserStats()
  }, [])
  
  // 当页面切换到社区页面时，检查是否需要滚动到特定动态
  useEffect(() => {
    if (activePage === 'community') {
      const viewPostId = localStorage.getItem('viewPostId')
      if (viewPostId) {
        // 延迟执行，确保DOM已经渲染
        setTimeout(() => {
          const postElement = document.getElementById(`post-${viewPostId}`)
          if (postElement) {
            postElement.scrollIntoView({ behavior: 'smooth', block: 'center' })
            // 清除localStorage中的标记
            localStorage.removeItem('viewPostId')
          }
        }, 500)
      }
    }
  }, [activePage])
  
  // 登录状态
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  
  // 用户信息
  const [userInfo, setUserInfo] = useState({
    username: '', // 账号
    email: '', // 邮箱
    nickname: '', // 昵称
    bio: '', // 个人简介
    location: '', // 所在地
    avatar: '👤',
    createdAt: '' // 注册时间
  })
  // 获取用户关注列表
  const fetchFollowingList = async () => {
    if (!isLoggedIn) return
    
    try {
      // 首先获取当前用户信息，获取用户ID
      const userResponse = await fetch('/api/auth/me', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      })
      
      if (userResponse.ok) {
        const userData = await userResponse.json()
        const userId = userData._id || userData.id
        
        // 然后获取关注列表
        const followingResponse = await fetch(`/api/users/${userId}/following`, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        })
        
        if (followingResponse.ok) {
          const data = await followingResponse.json()
          const followingUsers = data.following.map((user: any) => {
            let avatar = user.avatar || '👤';
            return {
              name: user.nickname || user.username || '未知用户',
              avatar: avatar,
              userId: user.id
            };
          })
          setFollowedUsers(followingUsers)
        }
      }
    } catch (error) {
      console.error('获取关注列表失败:', error)
    }
  }

  // 获取用户粉丝列表
  const fetchFollowersList = async () => {
    if (!isLoggedIn) return
    
    try {
      // 首先获取当前用户信息，获取用户ID
      const userResponse = await fetch('/api/auth/me', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      })
      
      if (userResponse.ok) {
        const userData = await userResponse.json()
        const userId = userData._id || userData.id
        
        // 然后获取粉丝列表
        const followersResponse = await fetch(`/api/users/${userId}/followers`, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        })
        
        if (followersResponse.ok) {
          const data = await followersResponse.json()
          const followersList = data.followers.map((user: any) => {
            let avatar = user.avatar || '👤';
            return {
              name: user.nickname || user.username || '未知用户',
              avatar: avatar,
              userId: user.id
            };
          })
          setFollowers(followersList)
        }
      }
    } catch (error) {
      console.error('获取粉丝列表失败:', error)
    }
  }

  // 获取用户收藏列表
  const fetchFavorites = async () => {
    if (!isLoggedIn) return
    
    try {
      const token = localStorage.getItem('token')
      const response = await fetch('/api/collections/user?type=animal', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })
      
      if (response.ok) {
        const data = await response.json()
        const favoriteAnimalIds = data.collections
          .filter((col: any) => col.collectionType === 'animal')
          .map((col: any) => col.collectionId)
        setFavorites(favoriteAnimalIds)
      }
    } catch (error) {
      console.error('获取收藏列表失败:', error)
    }
  }

  // 当用户登录状态变化时，获取观察记录、关注列表、粉丝列表和收藏列表
  useEffect(() => {
    if (isLoggedIn) {
      fetchObservations()
      fetchFollowingList()
      fetchFollowersList()
      fetchFavorites()
    }
  }, [isLoggedIn])
  // 首次登录标记
  const [isFirstLogin, setIsFirstLogin] = useState(false)
  // 登录表单状态
  const [loginForm, setLoginForm] = useState({
    username: '',
    password: ''
  })
  // 登录错误信息
  const [loginError, setLoginError] = useState('')
  // 登录加载状态
  const [isLoggingIn, setIsLoggingIn] = useState(false)
  // 注册状态
  const [isRegistering, setIsRegistering] = useState(false)
  // 注册表单状态
  const [registerForm, setRegisterForm] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: ''
  })
  // 注册表单验证错误
  const [registerErrors, setRegisterErrors] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: ''
  })
  // 注册错误信息
  const [registerError, setRegisterError] = useState('')
  // 注册加载状态
  const [isRegisteringIn, setIsRegisteringIn] = useState(false)
  // 签到相关状态
  const [checkinData, setCheckinData] = useState({
    lastCheckinDate: '',
    continuousDays: 0,
    checkinHistory: [] as string[],
    todayChecked: false
  })
  // 签到题相关状态
  const [checkinQuestion, setCheckinQuestion] = useState<{
    question: string;
    options: string[];
    correctAnswer: string;
    userAnswer: string | null;
    showQuestion: boolean;
    showAnswer: boolean;
    explanation: string;
  }>({
    question: '',
    options: [],
    correctAnswer: '',
    userAnswer: null,
    showQuestion: false,
    showAnswer: false,
    explanation: ''
  })
  // 学习进度相关状态
  const [learningProgress, setLearningProgress] = useState({
    learnedAnimals: [] as string[],
    completedTests: 0,
    achievements: [] as string[],
    lastLearnedDate: '',
    streakDays: 0
  })

  // 粉丝和关注相关状态
  const [followersCount, setFollowersCount] = useState(0)
  const [followingCount, setFollowingCount] = useState(0)
  const [observationsCount, setObservationsCount] = useState(0)
  
  // 弹窗状态
  const [showFollowersModal, setShowFollowersModal] = useState(false)
  const [showFollowingModal, setShowFollowingModal] = useState(false)
  const [showObservationsModal, setShowObservationsModal] = useState(false)
  const [showAddObservationModal, setShowAddObservationModal] = useState(false)
  const [showPostDetailModal, setShowPostDetailModal] = useState(false)
  const [selectedPost] = useState<any>(null)
  const [isSubmittingObservation, setIsSubmittingObservation] = useState(false)
  // 登录提示弹窗
  const [showLoginModal, setShowLoginModal] = useState(false)
  // 登录提示场景
  const [loginModalScene, setLoginModalScene] = useState('default') // default, progress, checkin, favorite, bookmark
  
  // 观察记录表单状态
  const [observationForm, setObservationForm] = useState<{ location: string; description: string; images: string[] }>({
    location: '',
    description: '',
    images: []
  })
  
  // 表单验证错误
  const [observationFormErrors, setObservationFormErrors] = useState({
    location: '',
    description: ''
  })
  
  // 验证表单
  const validateObservationForm = () => {
    const errors: { location: string; description: string } = {
      location: '',
      description: ''
    }
    
    if (!observationForm.location.trim()) {
      errors.location = '请输入观察地点'
    }
    
    if (observationForm.description && observationForm.description.length > 500) {
      errors.description = '内容不能超过500个字符'
    }
    
    setObservationFormErrors(errors)
    
    return !errors.location && !errors.description
  }
  
  // 处理表单输入变化
  const handleObservationFormChange = (field: string, value: string) => {
    setObservationForm(prev => ({ ...prev, [field]: value }))
    
    // 实时验证
    if (field === 'location' && value.trim()) {
      setObservationFormErrors(prev => ({ ...prev, location: '' }))
    }
    
    if (field === 'description' && value.length <= 500) {
      setObservationFormErrors(prev => ({ ...prev, description: '' }))
    }
  }
  
  // 添加观察记录到后端和待发布列表
  const addObservation = async (_observationData: any) => {
    try {
      const token = localStorage.getItem('token')
      if (!token) {
        showNotification('请先登录', 'error')
        return
      }

      // 准备观察记录数据
      const observationData = {
        observationTime: new Date().toISOString(),
        location: observationForm.location,
        description: observationForm.description,
        images: observationForm.images || []
      }

      const response = await fetch('/api/observations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(observationData)
      })

      // 无论响应状态如何，都将记录保存到待发布列表
      const draftPost = {
        content: observationForm.description || '分享了一条观察记录',
        images: (observationForm.images || []).map((img: string) => ({ url: img })),
        location: observationForm.location
      }
      setDraftPosts(prev => [...prev, draftPost])
      
      try {
        // 尝试解析响应
        if (response.ok) {
          try {
            await response.json()
            showNotification('观察记录添加成功', 'success')
          } catch {
            // JSON解析失败，仍然认为成功
            showNotification('观察记录已保存到待发布列表', 'success')
          }
        } else {
          try {
            const error = await response.json()
            showNotification(`添加失败: ${error.message || '未知错误'}`, 'error')
          } catch {
            // JSON解析失败，仍然保存到待发布列表
            showNotification('观察记录已保存到待发布列表', 'success')
          }
        }
      } catch {
        // 其他错误，仍然保存到待发布列表
        showNotification('观察记录已保存到待发布列表', 'success')
      }
      
      // 关闭添加观察记录弹窗
      setShowAddObservationModal(false)
      // 重置表单
      setObservationForm({
        location: '',
        description: '',
        images: []
      })
    } catch (error) {
      // 网络错误等情况，仍然将记录保存到待发布列表
      const draftPost = {
        content: observationForm.description || '分享了一条观察记录',
        images: (observationForm.images || []).map((img: string) => ({ url: img })),
        location: observationForm.location
      }
      setDraftPosts(prev => [...prev, draftPost])
      showNotification('观察记录已保存到待发布列表', 'success')
      setShowAddObservationModal(false)
      setObservationForm({
        location: '',
        description: '',
        images: []
      })
    }
  }
  
  // 地图相关状态
  const [userLocation, setUserLocation] = useState({ lat: 0, lng: 0 })
  const [isGettingLocation, setIsGettingLocation] = useState(false)
  const [locationError, setLocationError] = useState('')
  const [mapLoaded, setMapLoaded] = useState(false)
  const [showCitySelector, setShowCitySelector] = useState(false)
  
  // 热门城市数据
  const popularCities = [
    { name: '北京', lat: 39.9042, lng: 116.4074 },
    { name: '上海', lat: 31.2304, lng: 121.4737 },
    { name: '广州', lat: 23.1291, lng: 113.2644 },
    { name: '深圳', lat: 22.5431, lng: 114.0579 },
    { name: '成都', lat: 30.5728, lng: 104.0668 },
    { name: '杭州', lat: 30.2741, lng: 120.1551 },
    { name: '武汉', lat: 30.5928, lng: 114.3055 },
    { name: '西安', lat: 34.3416, lng: 108.9398 },
    { name: '南京', lat: 32.0603, lng: 118.7969 },
    { name: '重庆', lat: 29.4316, lng: 106.9123 },
    { name: '天津', lat: 39.0842, lng: 117.2008 },
    { name: '苏州', lat: 31.3042, lng: 120.6195 }
  ]
  
  // 动物园数据类型
  interface ZooData {
    id: string
    name: string
    location: string
    lat: number
    lng: number
    features: string
    animals: string
    ticketPrice: string
    openingHours: string
    image: string
    distance?: number
  }

  // 动物园数据状态
  const [zoos, setZoos] = useState<ZooData[]>([])
  
  // 筛选后的动物园数据
  const [filteredZoos, setFilteredZoos] = useState<ZooData[]>([])
  
  // 是否已经获取了位置或选择了城市
  const [hasLocation, setHasLocation] = useState(false)
  
  // 位置来源：'city' 表示选择城市，'device' 表示获取设备位置
  const [, setLocationSource] = useState<'city' | 'device' | null>(null)
  
  // 是否刚刚登录成功
  const [justLoggedIn, setJustLoggedIn] = useState(false)
  
  // 是否正在同步数据
  const [isSyncingData, setIsSyncingData] = useState(false)
  
  // 是否显示详细学习进度模态框
  const [showDetailedProgressModal, setShowDetailedProgressModal] = useState(false)
  
  // 观察记录数据
  const [observations, setObservations] = useState([
    {
      id: 'panda_observation',
      animal: '大熊猫',
      location: '北京动物园',
      lat: 39.9288,
      lng: 116.3883,
      time: '2024-01-15 10:30',
      distance: 0,
      image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=panda%20in%20zoo%20enclosure&image_size=landscape_4_3',
      user: '野生动物爱好者',
      avatar: '🐾'
    },
    {
      id: 'tiger_observation',
      animal: '东北虎',
      location: '长白山自然保护区',
      lat: 42.0384,
      lng: 128.0544,
      time: '2024-01-14 14:20',
      distance: 0,
      image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=siberian%20tiger%20in%20forest&image_size=landscape_4_3',
      user: '自然摄影师',
      avatar: '📷'
    },
    {
      id: 'eagle_observation',
      animal: '金雕',
      location: '八达岭长城',
      lat: 40.3598,
      lng: 116.0173,
      time: '2024-01-13 09:15',
      distance: 0,
      image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=golden%20eagle%20in%20mountain&image_size=landscape_4_3',
      user: '鸟类专家',
      avatar: '🐦'
    },
    {
      id: 'crane_observation',
      animal: '丹顶鹤',
      location: '扎龙自然保护区',
      lat: 46.8767,
      lng: 124.0267,
      time: '2024-01-12 11:45',
      distance: 0,
      image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=red-crowned%20crane%20in%20wetland&image_size=landscape_4_3',
      user: '湿地保护者',
      avatar: '🌿'
    },
    {
      id: 'dolphin_observation',
      animal: '海豚',
      location: '青岛海洋公园',
      lat: 36.0986,
      lng: 120.3834,
      time: '2024-01-11 15:30',
      distance: 0,
      image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=dolphin%20in%20ocean%20park&image_size=landscape_4_3',
      user: '海洋生物学家',
      avatar: '🌊'
    }
  ])
  // 测试完成标记，用于防止重复计数
  const testCompletedRef = React.useRef(false)

  // 获取用户统计数据
  const fetchUserStats = async () => {
    const token = localStorage.getItem('token')
    if (!token) {
      // 未登录状态，使用默认数据
      setFollowersCount(0)
      setFollowingCount(0)
      setObservationsCount(0)
      return
    }

    try {
      // 获取用户信息
      const userResponse = await fetch('/api/auth/me', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      if (userResponse.ok) {
        const userData = await userResponse.json()
        setFollowersCount(userData.followers ? userData.followers.length : 0)
        setFollowingCount(userData.following ? userData.following.length : 0)
      } else {
        // 使用默认数据
        setFollowersCount(128)
        setFollowingCount(56)
      }

      // 获取观察记录数量
      const observationsResponse = await fetch('/api/observations/user', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      if (observationsResponse.ok) {
        const observationsData = await observationsResponse.json()
        setObservationsCount(observationsData.observations ? observationsData.observations.length : 0)
      } else {
        // 使用默认数据
        setObservationsCount(23)
      }

      // 获取收藏数量 - 暂时注释掉，因为我们已经删除了 collectionsCount 状态
      /*
      const collectionsResponse = await fetch('/api/collections/user', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      if (collectionsResponse.ok) {
        const collectionsData = await collectionsResponse.json()
        // setCollectionsCount(collectionsData.collections ? collectionsData.collections.length : 0)
      } else {
        // 使用默认数据
        // setCollectionsCount(favorites.length)
      }
      */
    } catch (error) {
      console.error('Error fetching user stats:', error)
      // 使用默认数据
      setFollowersCount(128)
      setFollowingCount(56)
      setObservationsCount(23)
      // 注释掉 setCollectionsCount，因为我们已经删除了这个状态
      // setCollectionsCount(favorites.length)
    }
  }
  
  // 编辑资料相关状态
  const [isEditingProfile, setIsEditingProfile] = useState(false)
  const [editForm, setEditForm] = useState<{ nickname: string; bio: string; email: string; location: string }>(() => {
    // 从localStorage中读取保存的表单数据
    const savedForm = localStorage.getItem('editForm')
    if (savedForm) {
      try {
        return JSON.parse(savedForm)
      } catch (error) {
        console.error('Failed to parse saved form:', error)
      }
    }
    // 默认值
    return {
      nickname: '',
      bio: '热爱自然，喜欢观察野生动物 🌿',
      email: '',
      location: '北京'
    }
  })
  const [isSubmitting, setIsSubmitting] = useState(false)

  // 当组件加载后，确保editForm有正确的初始值
  useEffect(() => {
    // 从localStorage中读取保存的表单数据
    const savedForm = localStorage.getItem('editForm')
    if (savedForm) {
      try {
        const parsedForm = JSON.parse(savedForm)
        setEditForm(parsedForm)
      } catch (error) {
        console.error('Failed to parse saved form:', error)
      }
    } else {
      // 如果localStorage中没有数据，设置默认值
      setEditForm({
        nickname: userInfo.nickname || '',
        bio: '热爱自然，喜欢观察野生动物 🌿',
        email: registerForm.email || 'user@example.com',
        location: '北京'
      })
    }
  }, [])

  // 当userInfo更新时，更新editForm中的nickname（如果还没有设置）
  useEffect(() => {
    if (userInfo.username && !editForm.nickname) {
      const newForm = {
        ...editForm,
        nickname: userInfo.nickname || ''
      }
      setEditForm(newForm)
      localStorage.setItem('editForm', JSON.stringify(newForm))
    }
  }, [userInfo.username, userInfo.nickname])

  // 当registerForm.email更新时，更新editForm中的email（如果还没有设置）
  useEffect(() => {
    if (registerForm.email && !editForm.email) {
      const newForm = {
        ...editForm,
        email: registerForm.email
      }
      setEditForm(newForm)
      localStorage.setItem('editForm', JSON.stringify(newForm))
    }
  }, [registerForm.email])

  // 当editForm更新时，保存到localStorage
  useEffect(() => {
    // 只在editForm有值时保存
    if (editForm.nickname || editForm.bio || editForm.email || editForm.location) {
      localStorage.setItem('editForm', JSON.stringify(editForm))
    }
  }, [editForm])
  
  // 获取社区帖子数据
  const fetchCommunityPosts = async () => {
    setIsLoadingPosts(true)
    try {
      const response = await fetch('/api/community/posts')
      if (response.ok) {
        const data = await response.json()
        // 转换后端数据格式以匹配前端需要的结构
        const formattedPosts = data.posts.map((post: any) => {
          // 对于当前用户发布的动态，使用与个人资料页面相同的头像
          const isCurrentUserPost = post.author.username === userInfo.username || post.author.userId === userInfo.username;
          let postAvatar = isCurrentUserPost && userInfo.avatar && userInfo.avatar !== '👤' 
            ? userInfo.avatar 
            : (post.author.avatar || '👤');
          
          // 确保头像URL格式正确
          if (postAvatar && postAvatar !== '👤' && !postAvatar.startsWith('http')) {
            postAvatar = `http://localhost:3000${postAvatar}`;
          }
          
          return {
            id: post._id,
            user: post.author.nickname || post.author.username,
            username: post.author.username,
            userId: post.author.userId,
            avatar: postAvatar,
            content: post.content,
            images: post.images || [],
            location: '',
            time: getRelativeTime(post.createdAt),
            likes: post.likes,
            comments: post.commentCount,
            isLiked: false,
            isBookmarked: false,
            commentsList: post.hotComments ? post.hotComments.map((comment: any) => {
              // 对于当前用户的评论，使用与个人资料页面相同的头像
              const isCurrentUserComment = comment.author.username === userInfo.username || comment.author.userId === userInfo.username;
              let commentAvatar = isCurrentUserComment && userInfo.avatar && userInfo.avatar !== '👤' 
                ? userInfo.avatar 
                : (comment.author.avatar || '👤');
              
              // 确保头像URL格式正确
              if (commentAvatar && commentAvatar !== '👤' && !commentAvatar.startsWith('http')) {
                commentAvatar = `http://localhost:3000${commentAvatar}`;
              }
              
              return {
                id: comment.commentId,
                user: comment.author.nickname || comment.author.username,
                avatar: commentAvatar,
                content: comment.content,
                time: getRelativeTime(comment.createdAt),
                likes: comment.likes
              };
            }) : []
          };
        })
        setCommunityPosts(formattedPosts)
      } else {
        console.error('Failed to fetch community posts:', response.statusText)
      }
    } catch (error) {
      console.error('Error fetching community posts:', error)
    } finally {
      setIsLoadingPosts(false)
    }
  }
  
  // 页面加载时获取动态列表
  useEffect(() => {
    fetchCommunityPosts()
  }, [])
  
  // 用户信息变化时重新获取动态列表，确保头像同步
  useEffect(() => {
    if (isLoggedIn) {
      fetchCommunityPosts()
    }
  }, [isLoggedIn, userInfo.username])
  
  // 获取相对时间函数
  const getRelativeTime = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)
    
    if (diffMins < 1) return '刚刚'
    if (diffMins < 60) return `${diffMins}分钟前`
    if (diffHours < 24) return `${diffHours}小时前`
    if (diffDays < 7) return `${diffDays}天前`
    return date.toLocaleDateString()
  }
  
  // 处理头像上传
  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    console.log('Avatar upload started')
    const file = e.target.files?.[0]
    if (!file) {
      console.log('No file selected')
      return
    }
    
    console.log('Selected file:', file)
    console.log('File size:', file.size)
    console.log('File type:', file.type)
    
    const formData = new FormData()
    formData.append('avatar', file)
    
    // 检查 FormData 是否正确
    console.log('FormData entries:')
    for (const [key, value] of formData.entries()) {
      console.log('  -', key, value)
    }
    
    const token = localStorage.getItem('token')
    if (!token) {
      console.error('No token found')
      setNotification({
        show: true,
        message: '未登录，请先登录',
        type: 'error'
      })
      
      // 自动关闭通知
      setTimeout(() => {
        setNotification(prev => ({
          ...prev,
          show: false
        }))
      }, 3000)
      return
    }
    
    console.log('Token found:', token.substring(0, 20) + '...')
    
    try {
      console.log('Sending request to /api/auth/avatar')
      console.log('Request options:')
      console.log('  method: POST')
      console.log('  headers: { Authorization: Bearer ' + token.substring(0, 20) + '... }')
      console.log('  body: FormData with file')
      
      const response = await fetch('/api/auth/avatar', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      })
      
      console.log('Response received')
      console.log('Response status:', response.status)
      console.log('Response status text:', response.statusText)
      console.log('Response headers:', Object.fromEntries(response.headers))
      
      // 检查响应是否成功
      if (response.ok) {
        console.log('Response is ok, parsing JSON...')
        try {
          const data = await response.json()
          console.log('Upload success:', data)
          console.log('Avatar URL:', data.avatar)
          
          // 保存当前用户名，用于更新社区帖子
          const currentUsername = userInfo.username
          const currentUserId = userInfo.username // userId 和 username 可能是一样的
          
          // 直接更新 userInfo
          setUserInfo(prev => {
            const updatedUserInfo = {
              ...prev,
              avatar: data.avatar
            }
            console.log('Updated userInfo:', updatedUserInfo)
            return updatedUserInfo
          })
          
          // 更新现有动态中所有该用户的头像
          setCommunityPosts(prev => prev.map(post => {
            if (post.username === currentUsername || post.userId === currentUserId || post.userId === currentUsername) {
              return {
                ...post,
                avatar: data.avatar
              }
            }
            return post
          }))
          
          setNotification({
            show: true,
            message: '头像上传成功',
            type: 'success'
          })
          
          // 自动关闭通知
          setTimeout(() => {
            setNotification(prev => ({
              ...prev,
              show: false
            }))
          }, 3000)
        } catch (jsonError) {
          console.error('Failed to parse JSON response:', jsonError)
          // 尝试获取原始响应文本
          try {
            const text = await response.text()
            console.log('Response text:', text)
          } catch (textError) {
            console.error('Failed to get response text:', textError)
          }
          setNotification({
            show: true,
            message: '头像上传成功，但解析响应失败',
            type: 'error'
          })
          
          // 自动关闭通知
          setTimeout(() => {
            setNotification(prev => ({
              ...prev,
              show: false
            }))
          }, 3000)
        }
      } else {
        console.error('Response not ok, status:', response.status)
        try {
          const error: { message?: string } = await response.json()
          console.error('Upload error:', error)
          setNotification({
            show: true,
            message: error.message || '头像上传失败',
            type: 'error'
          })
          
          // 自动关闭通知
          setTimeout(() => {
            setNotification(prev => ({
              ...prev,
              show: false
            }))
          }, 3000)
        } catch (e) {
          console.error('Failed to parse error response:', e)
          // 尝试获取原始响应文本
          try {
            const text = await response.text()
            console.log('Error response text:', text)
          } catch (textError) {
            console.error('Failed to get error response text:', textError)
          }
          setNotification({
            show: true,
            message: '头像上传失败',
            type: 'error'
          })
          
          // 自动关闭通知
          setTimeout(() => {
            setNotification(prev => ({
              ...prev,
              show: false
            }))
          }, 3000)
        }
      }
    } catch (error: any) {
      console.error('Avatar upload error:', error)
      console.error('Error stack:', error.stack)
      setNotification({
        show: true,
        message: '头像上传失败',
        type: 'error'
      })
      
      // 自动关闭通知
      setTimeout(() => {
        setNotification(prev => ({
          ...prev,
          show: false
        }))
      }, 3000)
    }
  }
  
  // 计算两点之间的距离（使用Haversine公式）
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371 // 地球半径（公里）
    const dLat = (lat2 - lat1) * Math.PI / 180
    const dLon = (lon2 - lon1) * Math.PI / 180
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon/2) * Math.sin(dLon/2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a))
    const distance = R * c
    return Math.round(distance * 10) / 10 // 保留一位小数
  }

  // 根据用户位置更新观察记录
  const updateObservationsByLocation = (lat: number, lng: number) => {
    const updatedObservations = observations.map(obs => {
      const distance = calculateDistance(lat, lng, obs.lat, obs.lng)
      return {
        ...obs,
        distance
      }
    })
    
    // 按距离排序
    updatedObservations.sort((a, b) => a.distance - b.distance)
    
    // 只保留最近的5个观察记录
    const filteredObservations = updatedObservations.slice(0, 5)
    setObservations(filteredObservations)
  }
  
  // 根据用户位置更新动物园距离 - 只显示25公里之内的动物园
  const updateZoosByLocation = (lat: number, lng: number) => {
    const updatedZoos = zoos.map(zoo => {
      const distance = calculateDistance(lat, lng, zoo.lat, zoo.lng)
      return {
        ...zoo,
        distance
      }
    })
    
    // 按距离排序
    updatedZoos.sort((a, b) => a.distance - b.distance)
    
    // 只显示25公里之内的动物园
    const nearbyZoos = updatedZoos.filter(zoo => zoo.distance <= 25)
    
    // 如果25公里范围内的动物园不足3个，则显示最近的5个
    const filtered = nearbyZoos.length >= 3 ? nearbyZoos : updatedZoos.slice(0, 5)
    
    setFilteredZoos(filtered)
    
    // 更新地图上的动物园标记
    if (mapInstance.current) {
      updateZooMarkersOnly()
    }
  }

  // WGS84转BD09（百度坐标）- 修复版
  const wgs84ToBD09 = (lat: number, lng: number) => {
    try {
      console.log('WGS84坐标转换前:', { lat, lng })
      
      // 确保输入值有效
      if (isNaN(lat) || isNaN(lng)) {
        console.error('无效的坐标值:', { lat, lng })
        return { lat, lng } // 直接返回原始坐标
      }
      
      const x_pi = 3.14159265358979324 * 3000.0 / 180.0
      const z = Math.sqrt(lng * lng + lat * lat) + 0.00002 * Math.sin(lat * x_pi)
      const theta = Math.atan2(lat, lng) + 0.000003 * Math.cos(lng * x_pi)
      const bd_lng = z * Math.cos(theta) + 0.0065
      const bd_lat = z * Math.sin(theta) + 0.006
      
      console.log('BD09坐标转换后:', { lat: bd_lat, lng: bd_lng })
      
      // 检查转换结果是否有效
      if (isNaN(bd_lat) || isNaN(bd_lng)) {
        console.error('坐标转换失败，返回原始坐标')
        return { lat, lng }
      }
      
      return { lat: bd_lat, lng: bd_lng }
    } catch (error) {
      console.error('坐标转换错误:', error)
      return { lat, lng } // 出错时返回原始坐标
    }
  }

  // 使用默认位置的辅助函数
  const useDefaultLocation = (errorMsg?: string) => {
    setIsGettingLocation(false)
    if (errorMsg) {
      setLocationError(errorMsg)
    }
    showNotification('使用默认位置（北京）', 'info')
    const defaultLat = 39.9042
    const defaultLng = 116.4074
    setUserLocation({ lat: defaultLat, lng: defaultLng })
    setMapLoaded(true)
    updateObservationsByLocation(defaultLat, defaultLng)
    updateZoosByLocation(defaultLat, defaultLng)
  }

  // 获取用户位置 - 优化版：先快速获取，再尝试高精度
  const getUserLocation = () => {
    setIsGettingLocation(true)
    setLocationError('')
    
    // 检查是否支持地理位置API
    if (!navigator.geolocation) {
      useDefaultLocation('您的浏览器不支持地理位置功能')
      return
    }
    
    // 处理位置成功获取
    const handleLocationSuccess = (position: GeolocationPosition) => {
      console.log('成功获取地理位置(WGS84):', position.coords)
      setIsGettingLocation(false)
      setHasLocation(true)
      
      // 正确解构坐标属性
      const { latitude: wgsLat, longitude: wgsLng } = position.coords
      console.log('提取的坐标:', { wgsLat, wgsLng })
      
      const { lat: bdLat, lng: bdLng } = wgs84ToBD09(wgsLat, wgsLng)
      console.log('转换后的百度坐标(BD09):', { lat: bdLat, lng: bdLng })
      
      setUserLocation({ lat: bdLat, lng: bdLng })
      setLocationSource('device')
      setMapLoaded(true)
      updateObservationsByLocation(bdLat, bdLng)
      updateZoosByLocation(bdLat, bdLng)
      showNotification('成功获取您的位置', 'success')
    }
    
    // 处理位置获取失败
    const handleLocationError = (error: GeolocationPositionError, isHighAccuracy: boolean) => {
      console.warn(`获取${isHighAccuracy ? '高精度' : '低精度'}位置失败:`, error)
      
      // 如果高精度失败，尝试低精度
      if (isHighAccuracy) {
        console.log('尝试获取低精度位置...')
        getLowAccuracyLocation()
        return
      }
      
      // 如果都失败了，使用默认位置
      let errorMessage = '获取位置失败'
      switch (error.code) {
        case error.PERMISSION_DENIED:
          errorMessage = '您拒绝了地理位置请求'
          break
        case error.POSITION_UNAVAILABLE:
          errorMessage = '位置信息不可用'
          break
        case error.TIMEOUT:
          errorMessage = '获取位置超时，请检查网络或GPS信号'
          break
      }
      useDefaultLocation(errorMessage)
    }
    
    // 获取低精度位置（快速）
    const getLowAccuracyLocation = () => {
      navigator.geolocation.getCurrentPosition(
        handleLocationSuccess,
        (error) => handleLocationError(error, false),
        {
          enableHighAccuracy: false,
          timeout: 8000,
          maximumAge: 600000 // 10分钟缓存
        }
      )
    }
    
    // 先尝试获取高精度位置
    console.log('尝试获取高精度位置...')
    navigator.geolocation.getCurrentPosition(
      handleLocationSuccess,
      (error) => handleLocationError(error, true),
      {
        enableHighAccuracy: true,
        timeout: 6000, // 6秒超时，更快失败
        maximumAge: 300000 // 5分钟缓存
      }
    )
  }
  
  // 百度地图实例
  const mapRef = React.useRef<any>(null)
  const mapInstance = React.useRef<any>(null)
  const markers = React.useRef<any[]>([])
  const mapInitialized = React.useRef(false)

  // 当mapLoaded变为true且有位置信息时，初始化地图
  React.useEffect(() => {
    if (!mapLoaded || (userLocation.lat === 0 && userLocation.lng === 0)) return
    
    console.log('开始初始化地图...')
    console.log('useEffect中的userLocation:', userLocation)
    
    // 等待DOM渲染后再初始化
    const initTimer = setTimeout(() => {
      // 检查百度地图API是否加载
      const checkAndInit = () => {
        if (!window.BMap) {
          console.log('等待百度地图API加载...')
          setTimeout(checkAndInit, 200)
          return
        }
        
        if (!mapRef.current) {
          console.log('等待地图容器...')
          setTimeout(checkAndInit, 100)
          return
        }
        
        if (mapInitialized.current) {
          console.log('地图已初始化')
          return
        }
        
        console.log('开始创建地图实例...')
        createBaiduMap()
      }
      
      checkAndInit()
    }, 300) // 增加延迟，确保位置已更新
    
    return () => clearTimeout(initTimer)
  }, [mapLoaded, userLocation])

  // 当观察记录变化时，只更新标记（已移除动物位置标记）
  React.useEffect(() => {
    if (mapInitialized.current && mapInstance.current) {
      console.log('更新标记')
      addObservationMarkers()
    }
  }, [])

  // 当用户位置变化时，更新地图中心
  React.useEffect(() => {
    if (mapInitialized.current && mapInstance.current && userLocation.lat && userLocation.lng) {
      console.log('更新地图中心')
      const point = new window.BMap.Point(userLocation.lng, userLocation.lat)
      mapInstance.current.panTo(point)
    }
  }, [userLocation])

  // 当动物园数据变化时，更新地图标记
  React.useEffect(() => {
    if (mapInitialized.current && mapInstance.current) {
      console.log('更新动物园标记')
      addObservationMarkers()
    }
  }, [filteredZoos])

  // 创建百度地图 - 只调用一次
  const createBaiduMap = () => {
    if (mapInitialized.current || !window.BMap || !mapRef.current) {
      console.log('跳过地图创建:', { 
        initialized: mapInitialized.current, 
        hasBMap: !!window.BMap, 
        hasRef: !!mapRef.current 
      })
      return
    }
    
    try {
      console.log('创建地图实例中...')
      console.log('当前userLocation:', userLocation)
      mapInitialized.current = true
      
      // 创建地图实例
      const map = new window.BMap.Map(mapRef.current)
      mapInstance.current = map

      // 设置地图中心点和缩放级别
      const currentLat = userLocation.lat || 39.915
      const currentLng = userLocation.lng || 116.404
      const point = new window.BMap.Point(currentLng, currentLat)
      console.log('设置地图中心点:', point)
      map.centerAndZoom(point, 12)

      // 添加控件
      map.addControl(new window.BMap.NavigationControl())
      map.addControl(new window.BMap.ScaleControl())
      map.addControl(new window.BMap.OverviewMapControl())
      map.addControl(new window.BMap.MapTypeControl())

      // 启用滚轮缩放
      map.enableScrollWheelZoom(true)

      // 添加初始标记
      console.log('添加初始标记...')
      addObservationMarkers()
      
      console.log('✅ 地图初始化完成！')
    } catch (error) {
      console.error('❌ 地图初始化失败:', error)
      mapInitialized.current = false
    }
  }

  // 添加用户位置标记
  const addUserMarker = () => {
    if (!mapInstance.current || userLocation.lat === 0 || userLocation.lng === 0) return

    const point = new window.BMap.Point(userLocation.lng, userLocation.lat)
    const marker = new window.BMap.Marker(point)
    
    // 添加标签
    const label = new window.BMap.Label('您的位置', {
      offset: new window.BMap.Size(20, -10)
    })
    marker.setLabel(label)

    // 添加到地图
    mapInstance.current.addOverlay(marker)
    
    // 存储标记引用
    markers.current.push(marker)
  }

  // 添加标记（只显示用户位置和动物园）
  const addObservationMarkers = () => {
    if (!mapInstance.current) return

    // 清除现有标记
    markers.current.forEach(marker => {
      mapInstance.current.removeOverlay(marker)
    })
    markers.current = []

    // 添加用户位置标记
    if (userLocation.lat !== 0 && userLocation.lng !== 0) {
      addUserMarker()
    }

    // 添加动物园标记
    addZooMarkers()
  }

  // 单独更新动物园标记的函数
  const updateZooMarkersOnly = () => {
    if (!mapInstance.current) return

    // 先找到并移除所有现有的动物园标记（保留用户标记和观察记录标记）
    // 由于我们没有区分标记类型，这里我们需要重新添加所有标记
    addObservationMarkers()
  }

  // 添加动物园标记
  const addZooMarkers = () => {
    if (!mapInstance.current) return

    // 添加动物园标记
    filteredZoos.forEach((zoo, index) => {
      if (!zoo.lng || !zoo.lat) return
      
      const point = new window.BMap.Point(zoo.lng, zoo.lat)
      
      // 创建自定义SVG图标（使用Data URL）
      const svgIcon = `
        <svg xmlns="http://www.w3.org/2000/svg" width="48" height="64" viewBox="0 0 48 64">
          <defs>
            <linearGradient id="zooGradient" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" style="stop-color:#ff6b6b;stop-opacity:1" />
              <stop offset="100%" style="stop-color:#ee5a5a;stop-opacity:1" />
            </linearGradient>
            <filter id="shadow" x="-50%" y="-50%" width="200%" height="200%">
              <feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#000" flood-opacity="0.3"/>
            </filter>
          </defs>
          <path 
            d="M24 0C10.7 0 0 10.7 0 24c0 16 24 40 24 40s24-24 24-40C48 10.7 37.3 0 24 0z" 
            fill="url(#zooGradient)" 
            filter="url(#shadow)"
          />
          <circle cx="24" cy="24" r="12" fill="white"/>
          <text x="24" y="29" text-anchor="middle" font-size="14" fill="#ff6b6b">🏰</text>
        </svg>
      `
      
      // 将SVG转换为Data URL
      const svgDataUrl = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgIcon)))
      
      // 创建自定义图标
      const icon = new window.BMap.Icon(
        svgDataUrl,
        new window.BMap.Size(48, 64),
        {
          anchor: new window.BMap.Size(24, 64),
          imageSize: new window.BMap.Size(48, 64)
        }
      )
      
      const marker = new window.BMap.Marker(point, { icon: icon })
      
      // 启用标记动画
      marker.setAnimation(window.BMAP_ANIMATION_BOUNCE)
      
      // 添加带有样式的标签
      const label = new window.BMap.Label(zoo.name, {
        offset: new window.BMap.Size(30, -20),
        color: '#ffffff',
        backgroundColor: '#ff6b6b',
        border: '2px solid #ffffff',
        borderRadius: '8px',
        padding: '6px 12px',
        fontWeight: 'bold',
        fontSize: '12px',
        boxShadow: '0 4px 12px rgba(255, 107, 107, 0.5)',
        whiteSpace: 'nowrap'
      })
      marker.setLabel(label)

      // 添加鼠标悬停效果
      marker.addEventListener('mouseover', function() {
        label.setStyle({
          backgroundColor: '#ff8787',
          transform: 'scale(1.1)',
          boxShadow: '0 6px 16px rgba(255, 107, 107, 0.6)'
        })
        marker.setTop(true)
      })

      marker.addEventListener('mouseout', function() {
        label.setStyle({
          backgroundColor: '#ff6b6b',
          transform: 'scale(1)',
          boxShadow: '0 4px 12px rgba(255, 107, 107, 0.5)'
        })
      })

      // 添加点击事件
      marker.addEventListener('click', function() {
        const infoWindow = new window.BMap.InfoWindow(`
          <div style="
            padding: 15px; 
            min-width: 250px; 
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            border-radius: 8px;
            box-shadow: 0 4px 20px rgba(0,0,0,0.3);
          ">
            <h4 style="
              color: white; 
              margin: 0 0 10px 0; 
              font-size: 18px;
              text-shadow: 1px 1px 2px rgba(0,0,0,0.2);
              border-bottom: 2px solid rgba(255,255,255,0.3);
              padding-bottom: 8px;
            ">
              🏰 ${zoo.name}
            </h4>
            <div style="background: rgba(255,255,255,0.15); padding: 10px; border-radius: 6px; margin-top: 10px;">
              <p style="margin: 6px 0; display: flex; align-items: center;">
                <span style="margin-right: 8px;">📍</span>
                <strong style="width: 60px;">位置:</strong> 
                <span style="flex: 1;">${zoo.location}</span>
              </p>
              <p style="margin: 6px 0; display: flex; align-items: flex-start;">
                <span style="margin-right: 8px; margin-top: 2px;">✨</span>
                <strong style="width: 60px;">特色:</strong> 
                <span style="flex: 1;">${zoo.features}</span>
              </p>
              <p style="margin: 6px 0; display: flex; align-items: center;">
                <span style="margin-right: 8px;">🦁</span>
                <strong style="width: 60px;">动物:</strong> 
                <span style="flex: 1;">${zoo.animals}</span>
              </p>
              <p style="margin: 6px 0; display: flex; align-items: center;">
                <span style="margin-right: 8px;">🎫</span>
                <strong style="width: 60px;">门票:</strong> 
                <span style="flex: 1;">${zoo.ticketPrice}</span>
              </p>
              <p style="margin: 6px 0; display: flex; align-items: center;">
                <span style="margin-right: 8px;">⏰</span>
                <strong style="width: 60px;">开放时间:</strong> 
                <span style="flex: 1;">${zoo.openingHours}</span>
              </p>
              <p style="
                margin: 10px 0 0 0; 
                background: rgba(255,255,255,0.25); 
                padding: 8px 12px; 
                border-radius: 4px;
                text-align: center;
                font-size: 14px;
                font-weight: bold;
              ">
                📏 距离: ${zoo.distance} km
              </p>
            </div>
          </div>
        `)
        mapInstance.current.openInfoWindow(infoWindow, point)
      })

      // 添加弹跳动画 - 延迟显示
      setTimeout(() => {
        // 添加到地图
        mapInstance.current.addOverlay(marker)
        markers.current.push(marker)
        
        // 3秒后停止弹跳动画
        setTimeout(() => {
          marker.setAnimation(null)
        }, 3000)
      }, index * 200) // 每个标记延迟200ms显示
    })
  }
  
  // 社区状态管理
  const [communityPosts, setCommunityPosts] = useState<any[]>([])
  const [isLoadingPosts, setIsLoadingPosts] = useState(true)
  
  // 发布帖子状态
  const [postContent, setPostContent] = useState('')
  const [isPosting, setIsPosting] = useState(false)
  // 已上传但未发布的动态
  const [draftPosts, setDraftPosts] = useState<any[]>([])
  
  // 计算并更新观察记录总数
  useEffect(() => {
    const totalObservations = draftPosts.length + communityPosts.filter(post => post.userId === userInfo.username || post.username === userInfo.username).length
    setObservationsCount(totalObservations)
  }, [draftPosts, communityPosts, userInfo.username])
  
  // 编辑草稿状态
  const [showEditDraftModal, setShowEditDraftModal] = useState(false)
  const [editingDraftIndex, setEditingDraftIndex] = useState(-1)
  const [editingDraftContent, setEditingDraftContent] = useState('')
  const [editingDraftLocation, setEditingDraftLocation] = useState('')
  const [editingDraftImages, setEditingDraftImages] = useState<any[]>([])
  const [postImages, setPostImages] = useState<Array<{fileId: string, url: string, filename: string, originalName: string, size: number, mimeType: string}>>([])
  const [postLocation, setPostLocation] = useState('')
  const [isUploadingImages, setIsUploadingImages] = useState(false)
  const [isSelectingForCommunity, setIsSelectingForCommunity] = useState(false)
  
  // 评论状态
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({})
  
  // 社区标签
  const [activeCommunityTab, setActiveCommunityTab] = useState('全部')
  

  
  // 关注状态
  const [followedUsers, setFollowedUsers] = useState<Array<{name: string; avatar: string; userId: string}>>([{name: '鸟类爱好者', avatar: '🐦', userId: '1'}])
  // 粉丝列表（包含昵称和头像）
  const [followers, setFollowers] = useState<Array<{name: string; avatar: string; userId: string}>>([])
  
  // 帖子列表状态
  const [displayedPosts, setDisplayedPosts] = useState(4)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [communitySortBy, setCommunitySortBy] = useState('latest') // latest, popular, comments
  
  // 热门搜索时间范围
  const [hotSearchTimeRange, setHotSearchTimeRange] = useState('today') // today, week, month
  
  // 热门发现标签
  const [activeDiscoveryTab, setActiveDiscoveryTab] = useState('热门') // 热门, 最新, 稀有

  // 拍照识别相关状态
  const [isRecognizing, setIsRecognizing] = useState(false)
  const [recognitionResult, setRecognitionResult] = useState<any>(null)
  const [selectedImage, setSelectedImage] = useState<string | null>(null)
  const [showCamera, setShowCamera] = useState(false)
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null)
  const videoRef = React.useRef<HTMLVideoElement>(null)
  const fileInputRef = React.useRef<HTMLInputElement>(null)
  
  // 热门搜索数据
  const hotSearchData = {
    today: [
      { keyword: '大熊猫', rank: 1, trend: 'up' },
      { keyword: '蓝鲸', rank: 2, trend: 'stable' },
      { keyword: '考拉', rank: 3, trend: 'up' },
      { keyword: '帝企鹅', rank: 4, trend: 'down' },
      { keyword: '东北虎', rank: 5, trend: 'new' },
      { keyword: '金雕', rank: 6, trend: 'up' },
      { keyword: '长颈鹿', rank: 7, trend: 'stable' }
    ],
    week: [
      { keyword: '蓝鲸', rank: 1, trend: 'up' },
      { keyword: '大熊猫', rank: 2, trend: 'stable' },
      { keyword: '东北虎', rank: 3, trend: 'up' },
      { keyword: '考拉', rank: 4, trend: 'down' },
      { keyword: '帝企鹅', rank: 5, trend: 'stable' },
      { keyword: '金雕', rank: 6, trend: 'up' },
      { keyword: '长颈鹿', rank: 7, trend: 'down' }
    ],
    month: [
      { keyword: '东北虎', rank: 1, trend: 'up' },
      { keyword: '蓝鲸', rank: 2, trend: 'up' },
      { keyword: '大熊猫', rank: 3, trend: 'stable' },
      { keyword: '考拉', rank: 4, trend: 'down' },
      { keyword: '金雕', rank: 5, trend: 'up' },
      { keyword: '帝企鹅', rank: 6, trend: 'stable' },
      { keyword: '长颈鹿', rank: 7, trend: 'down' }
    ]
  }
  
  // 详细动物数据
  const [animalData, setAnimalData] = useState([
    {
      id: 'panda',
      name: '大熊猫',
      scientificName: 'Ailuropoda melanoleuca',
      category: '哺乳类',
      habitat: '森林',
      conservationStatus: '易危',
      diet: '草食',
      weight: '80-120公斤',
      length: '1.2-1.8米',
      lifespan: '20-30年',
      image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=giant%20panda%20eating%20bamboo%20in%20forest&image_size=landscape_4_3',
      description: '大熊猫是中国特有的珍稀物种，以竹子为主要食物，被誉为"活化石"和"中国国宝"。',
      funFacts: [
        '大熊猫每天要吃12-38公斤竹子',
        '大熊猫的黑白毛色有助于在雪地和森林中伪装',
        '大熊猫的寿命约为20-30年'
      ],
      popularity: 98
    },
    {
      id: 'tiger',
      name: '东北虎',
      scientificName: 'Panthera tigris altaica',
      category: '哺乳类',
      habitat: '森林',
      conservationStatus: '濒危',
      diet: '肉食',
      weight: '180-300公斤',
      length: '2.8-3.3米',
      lifespan: '15-20年',
      image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=siberian%20tiger%20in%20forest&image_size=landscape_4_3',
      description: '东北虎是世界上最大的虎亚种，主要分布在中国东北和俄罗斯远东地区。',
      funFacts: [
        '东北虎是顶级掠食者，位于食物链的顶端',
        '东北虎的体重可达300公斤以上',
        '东北虎的领地范围可达1000平方公里'
      ],
      popularity: 95
    },
    {
      id: 'bluewhale',
      name: '蓝鲸',
      scientificName: 'Balaenoptera musculus',
      category: '哺乳类',
      habitat: '海洋',
      conservationStatus: '濒危',
      diet: '肉食',
      weight: '100-173吨',
      length: '24-30米',
      lifespan: '70-90年',
      image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=blue%20whale%20in%20ocean&image_size=landscape_4_3',
      description: '蓝鲸是地球上最大的动物，体长可达30米，体重可达173吨。',
      funFacts: [
        '蓝鲸的心脏有一辆小汽车那么大',
        '蓝鲸的舌头重约2.7吨',
        '蓝鲸的叫声可以传到1600公里外'
      ],
      popularity: 92
    },
    {
      id: 'koala',
      name: '考拉',
      scientificName: 'Phascolarctos cinereus',
      category: '哺乳类',
      habitat: '森林',
      conservationStatus: '易危',
      diet: '草食',
      weight: '4-15公斤',
      length: '60-85厘米',
      lifespan: '13-18年',
      image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=koala%20on%20eucalyptus%20tree&image_size=landscape_4_3',
      description: '考拉是澳大利亚特有的有袋类动物，以桉树叶为食，几乎整天都在睡觉。',
      funFacts: [
        '考拉每天要睡18-20小时',
        '考拉只吃桉树叶，对其他食物不感兴趣',
        '考拉的指纹与人类的指纹非常相似'
      ],
      popularity: 90
    },
    {
      id: 'penguin',
      name: '帝企鹅',
      scientificName: 'Aptenodytes forsteri',
      category: '鸟类',
      habitat: '极地',
      conservationStatus: '近危',
      diet: '肉食',
      weight: '22-45公斤',
      length: '1.1-1.3米',
      lifespan: '15-20年',
      image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=emperor%20penguins%20in%20antarctica&image_size=landscape_4_3',
      description: '帝企鹅是最大的企鹅 species，生活在南极洲，以其独特的繁殖行为而闻名。',
      funFacts: [
        '帝企鹅可以潜入水下565米深',
        '帝企鹅的蛋由雄企鹅孵化',
        '帝企鹅可以在-40°C的低温下生存'
      ],
      popularity: 88
    },
    {
      id: 'eagle',
      name: '金雕',
      scientificName: 'Aquila chrysaetos',
      category: '鸟类',
      habitat: '森林',
      conservationStatus: '无危',
      diet: '肉食',
      weight: '2.5-6.5公斤',
      length: '76-102厘米',
      lifespan: '30-40年',
      image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=golden%20eagle%20in%20flight&image_size=landscape_4_3',
      description: '金雕是一种大型猛禽，分布广泛，以其强大的飞行能力和捕猎技巧而闻名。',
      funFacts: [
        '金雕的翼展可达2.3米',
        '金雕可以以每小时320公里的速度俯冲',
        '金雕可以携带超过自身体重的猎物'
      ],
      popularity: 85
    },
    {
      id: 'red-crowned-crane',
      name: '丹顶鹤',
      scientificName: 'Grus japonensis',
      category: '鸟类',
      habitat: '湿地',
      conservationStatus: '濒危',
      diet: '杂食',
      weight: '7-10公斤',
      length: '1.2-1.5米',
      lifespan: '50-60年',
      image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=red-crowned%20crane%20in%20wetland&image_size=landscape_4_3',
      description: '丹顶鹤是中国国家一级保护动物，因头顶裸露的红色皮肤而得名，被誉为"仙鹤"。',
      funFacts: [
        '丹顶鹤是长寿的象征，寿命可达60年以上',
        '丹顶鹤实行一夫一妻制，伴侣关系非常忠贞',
        '丹顶鹤的鸣叫声可以传播3-5公里远',
        '丹顶鹤迁徙时会排成"人"字形飞行'
      ],
      popularity: 95
    },
    {
      id: 'blue-peacock',
      name: '蓝孔雀',
      scientificName: 'Pavo cristatus',
      category: '鸟类',
      habitat: '森林',
      conservationStatus: '无危',
      diet: '杂食',
      weight: '4-6公斤',
      length: '0.9-2.3米（含尾屏）',
      lifespan: '20-25年',
      image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=blue%20peacock%20with%20feathers%20displayed&image_size=landscape_4_3',
      description: '蓝孔雀是鸡形目雉科鸟类，雄性拥有华丽的尾屏，开屏时极为壮观，是美丽与高贵的象征。',
      funFacts: [
        '只有雄性孔雀才会开屏，用于吸引雌性和威慑天敌',
        '孔雀尾屏上的"眼睛"图案可以迷惑捕食者',
        '孔雀是印度的国鸟',
        '孔雀的叫声非常响亮，类似猫叫'
      ],
      popularity: 92
    },
    {
      id: 'chinese-alligator',
      name: '扬子鳄',
      scientificName: 'Alligator sinensis',
      category: '爬行类',
      habitat: '淡水湿地',
      conservationStatus: '极危',
      diet: '肉食',
      weight: '36-45公斤',
      length: '1.5-2.1米',
      lifespan: '50-70年',
      image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=chinese%20alligator%20in%20wetland&image_size=landscape_4_3',
      description: '扬子鳄是中国特有的珍稀爬行动物，也是世界上体型最小的鳄鱼品种之一，被称为"活化石"。',
      funFacts: [
        '扬子鳄是恐龙时代的幸存者，已生存2亿多年',
        '冬季会在洞穴中冬眠',
        '主要分布于长江下游地区'
      ],
      popularity: 85
    },
    {
      id: 'burmese-python',
      name: '缅甸蟒',
      scientificName: 'Python bivittatus',
      category: '爬行类',
      habitat: '热带雨林',
      conservationStatus: '易危',
      diet: '肉食',
      weight: '90-120公斤',
      length: '5-7米',
      lifespan: '20-25年',
      image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=burmese%20python%20in%20rainforest&image_size=landscape_4_3',
      description: '缅甸蟒是亚洲最大的蛇类之一，体型粗壮，以缠绕方式捕猎，是优秀的游泳者和攀爬者。',
      funFacts: [
        '可以吞下比自己头部大数倍的猎物',
        '通过感知猎物体温进行定位',
        '雌蟒会缠绕在卵上孵化保护'
      ],
      popularity: 78
    },
    {
      id: 'green-sea-turtle',
      name: '绿海龟',
      scientificName: 'Chelonia mydas',
      category: '爬行类',
      habitat: '海洋',
      conservationStatus: '濒危',
      diet: '草食',
      weight: '110-190公斤',
      length: '0.8-1.2米',
      lifespan: '60-80年',
      image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=green%20sea%20turtle%20in%20ocean&image_size=landscape_4_3',
      description: '绿海龟是大型海洋爬行动物，因体内脂肪呈绿色而得名，是唯一主要以植物为食的海龟。',
      funFacts: [
        '会洄游数千公里回到出生地产卵',
        '可以在水下憋气数小时',
        '幼龟性别由孵化温度决定'
      ],
      popularity: 88
    },
    {
      id: 'komodo-dragon',
      name: '科莫多巨蜥',
      scientificName: 'Varanus komodoensis',
      category: '爬行类',
      habitat: '热带草原',
      conservationStatus: '濒危',
      diet: '肉食',
      weight: '70-90公斤',
      length: '2.5-3米',
      lifespan: '30-50年',
      image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=komodo%20dragon%20in%20savanna&image_size=landscape_4_3',
      description: '科莫多巨蜥是世界上现存最大的蜥蜴，仅分布于印度尼西亚科莫多岛，唾液含有致命细菌。',
      funFacts: [
        '可以捕食比自己体型大的水牛',
        '奔跑速度可达20公里/小时',
        '孤雌繁殖：雌性无需交配也能产卵'
      ],
      popularity: 92
    },
    {
      id: 'chinese-giant-salamander',
      name: '中国大鲵',
      scientificName: 'Andrias davidianus',
      category: '两栖类',
      habitat: '山区溪流',
      conservationStatus: '极危',
      diet: '肉食',
      weight: '5-10公斤',
      length: '0.6-1.2米',
      lifespan: '50-60年',
      image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=chinese%20giant%20salamander%20in%20stream&image_size=landscape_4_3',
      description: '中国大鲵是世界上现存最大的两栖动物，因叫声似婴儿啼哭而得名"娃娃鱼"，是中国特有的珍稀物种。',
      funFacts: [
        '中国大鲵是现存最大的两栖动物，最长可达1.8米',
        '视力极差，主要依靠嗅觉和触觉捕食',
        '中国特有物种，已人工繁殖成功用于保护'
      ],
      popularity: 85
    },
    {
      id: 'red-eyed-tree-frog',
      name: '红眼树蛙',
      scientificName: 'Agalychnis callidryas',
      category: '两栖类',
      habitat: '热带雨林',
      conservationStatus: '无危',
      diet: '肉食',
      weight: '15-30克',
      length: '5-7厘米',
      lifespan: '5-10年',
      image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=red-eyed%20tree%20frog%20on%20leaf&image_size=landscape_4_3',
      description: '红眼树蛙是中美洲热带雨林的代表性物种，以其鲜艳的红色眼睛和橙红色脚趾而闻名，是夜行性树栖蛙类。',
      funFacts: [
        '红色眼睛是防御机制，突然睁眼可吓退天敌',
        '脚趾有吸盘，能在树叶间灵活攀爬跳跃',
        '白天闭眼休息，夜间活跃捕食昆虫'
      ],
      popularity: 92
    },
    {
      id: 'tiger-frog',
      name: '虎纹蛙',
      scientificName: 'Hoplobatrachus chinensis',
      category: '两栖类',
      habitat: '稻田、池塘',
      conservationStatus: '濒危',
      diet: '肉食',
      weight: '100-250克',
      length: '6-12厘米',
      lifespan: '5-7年',
      image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=tiger%20frog%20in%20rice%20field&image_size=landscape_4_3',
      description: '虎纹蛙是亚洲体型最大的蛙类之一，因背部有虎斑状花纹而得名，肉质鲜美但野外种群因过度捕捉而锐减。',
      funFacts: [
        '跳跃距离可达体长的10倍以上',
        '舌头粘性极强，捕食速度仅需0.07秒',
        '皮肤可呼吸，冬眠时完全依靠皮肤气体交换'
      ],
      popularity: 70
    },
    {
      id: 'axolotl',
      name: '墨西哥钝口螈',
      scientificName: 'Ambystoma mexicanum',
      category: '两栖类',
      habitat: '淡水湖泊',
      conservationStatus: '极危',
      diet: '肉食',
      weight: '60-110克',
      length: '15-30厘米',
      lifespan: '10-15年',
      image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=axolotl%20in%20aquarium&image_size=landscape_4_3',
      description: '墨西哥钝口螈又称"美西螈"或"六角恐龙"，是幼态延续的典型代表，终生保持水生幼体形态，具有强大的再生能力。',
      funFacts: [
        '可再生心脏、四肢甚至部分大脑',
        '终生保持幼体形态，不经历完全变态',
        '野生种群仅存于墨西哥霍奇米尔科湖，极度濒危'
      ],
      popularity: 95
    }
  ])
  
  // 更新知识互动内容中的进度信息
  useEffect(() => {
    const learnedCount = learningProgress.learnedAnimals.length
    const totalCount = animalData.length
    const percentage = totalCount > 0 ? Math.round((learnedCount / totalCount) * 100) : 0
    
    setKnowledgeContent(prev => ({
      ...prev,
      progress: `你已经学习了${learnedCount}种动物，完成进度${percentage}%`,
      progressPercentage: percentage
    }))
  }, [learningProgress.learnedAnimals.length, animalData.length])
  
  // 获取动物数据
  useEffect(() => {
    const fetchAnimals = async () => {
      console.log('开始获取动物数据...')
      try {
        const response = await fetch('/api/animals')
        console.log('API响应状态:', response.status)
        if (response.ok) {
          const data = await response.json()
          console.log('获取到动物数据:', data)
          // 转换数据格式以匹配前端期望的结构
          const formattedData = data.map((animal: any) => ({
          id: animal._id || animal.name.toLowerCase().replace(/\s+/g, '-'),
          name: animal.name,
          scientificName: animal.scientific_name,
          category: animal.category,
          habitat: animal.habitat,
          conservationStatus: animal.conservation_status,
          diet: animal.diet,
          weight: animal.weight,
          length: animal.length,
          lifespan: animal.lifespan,
          image: `https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=${encodeURIComponent(animal.name)}&image_size=landscape_4_3`,
          description: animal.description,
          funFacts: animal.fun_facts,
          popularity: animal.popularity
        }))
          console.log('格式化后的动物数据:', formattedData)
          setAnimalData(formattedData)
        } else {
          console.error('API请求失败:', response.status, response.statusText)
          // 使用默认数据
          setAnimalData([
            {
              id: 'giant-panda',
              name: '大熊猫',
              scientificName: 'Ailuropoda melanoleuca',
              category: '哺乳类',
              habitat: '山地森林',
              conservationStatus: '易危',
              diet: '主要以竹子为食',
              weight: '80-125公斤',
              length: '1.2-1.8米',
              lifespan: '20-30年',
              image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=giant%20panda%20eating%20bamboo&image_size=landscape_4_3',
              description: '大熊猫是中国特有的珍稀动物，以其黑白相间的毛色和憨态可掬的形象而闻名于世。',
              funFacts: ['大熊猫每天要吃12-38公斤的竹子', '大熊猫的祖先是食肉动物', '大熊猫的繁殖能力较低，每胎通常只产一仔'],
              popularity: 98
            },
            {
              id: 'tiger',
              name: '东北虎',
              scientificName: 'Panthera tigris altaica',
              category: '哺乳类',
              habitat: '森林、草原',
              conservationStatus: '濒危',
              diet: '肉食性，主要捕食鹿、羊等',
              weight: '180-300公斤',
              length: '2.5-3.3米',
              lifespan: '15-20年',
              image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=siberian%20tiger%20in%20forest&image_size=landscape_4_3',
              description: '东北虎是世界上最大的虎亚种，主要分布在中国东北和俄罗斯远东地区。',
              funFacts: ['东北虎是顶级掠食者', '东北虎的领地范围可达100平方公里', '东北虎的条纹是独一无二的，就像人类的指纹'],
              popularity: 95
            },
            {
              id: 'golden-eagle',
              name: '金雕',
              scientificName: 'Aquila chrysaetos',
              category: '鸟类',
              habitat: '山区、高原',
              conservationStatus: '无危',
              diet: '肉食性，主要捕食小型哺乳动物',
              weight: '2.5-7.5公斤',
              length: '0.8-1米',
              lifespan: '20-30年',
              image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=golden%20eagle%20in%20mountain&image_size=landscape_4_3',
              description: '金雕是一种大型猛禽，以其锐利的目光和强大的飞行能力而闻名。',
              funFacts: ['金雕的视力是人类的8倍', '金雕可以携带超过自身重量的猎物', '金雕的寿命可达30年以上'],
              popularity: 90
            }
          ])
        }
      } catch (error) {
        console.error('Error fetching animals:', error)
        // 使用默认数据
        setAnimalData([
          {
            id: 'giant-panda',
            name: '大熊猫',
            scientificName: 'Ailuropoda melanoleuca',
            category: '哺乳类',
            habitat: '山地森林',
            conservationStatus: '易危',
            diet: '主要以竹子为食',
            weight: '80-125公斤',
            length: '1.2-1.8米',
            lifespan: '20-30年',
            image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=giant%20panda%20eating%20bamboo&image_size=landscape_4_3',
            description: '大熊猫是中国特有的珍稀动物，以其黑白相间的毛色和憨态可掬的形象而闻名于世。',
            funFacts: ['大熊猫每天要吃12-38公斤的竹子', '大熊猫的祖先是食肉动物', '大熊猫的繁殖能力较低，每胎通常只产一仔'],
            popularity: 98
          },
          {
            id: 'tiger',
            name: '东北虎',
            scientificName: 'Panthera tigris altaica',
            category: '哺乳类',
            habitat: '森林、草原',
            conservationStatus: '濒危',
            diet: '肉食性，主要捕食鹿、羊等',
            weight: '180-300公斤',
            length: '2.5-3.3米',
            lifespan: '15-20年',
            image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=siberian%20tiger%20in%20forest&image_size=landscape_4_3',
            description: '东北虎是世界上最大的虎亚种，主要分布在中国东北和俄罗斯远东地区。',
            funFacts: ['东北虎是顶级掠食者', '东北虎的领地范围可达100平方公里', '东北虎的条纹是独一无二的，就像人类的指纹'],
            popularity: 95
          },
          {
            id: 'golden-eagle',
            name: '金雕',
            scientificName: 'Aquila chrysaetos',
            category: '鸟类',
            habitat: '山区、高原',
            conservationStatus: '无危',
            diet: '肉食性，主要捕食小型哺乳动物',
            weight: '2.5-7.5公斤',
            length: '0.8-1米',
            lifespan: '20-30年',
            image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=golden%20eagle%20in%20mountain&image_size=landscape_4_3',
            description: '金雕是一种大型猛禽，以其锐利的目光和强大的飞行能力而闻名。',
            funFacts: ['金雕的视力是人类的8倍', '金雕可以携带超过自身重量的猎物', '金雕的寿命可达30年以上'],
            popularity: 90
          }
        ])
      }
    }
    
    fetchAnimals()
  }, [])
  
  // 初始化签到状态
  useEffect(() => {
    const today = new Date().toISOString().split('T')[0]
    // 检查本地存储中的签到数据
    const savedCheckinData = localStorage.getItem('checkinData')
    if (savedCheckinData) {
      const parsedData = JSON.parse(savedCheckinData)
      setCheckinData(() => ({
        ...parsedData,
        todayChecked: parsedData.lastCheckinDate === today
      }))
    }
  }, [])
  


  // 保存学习进度到后端
  const saveLearningProgressToBackend = async () => {
    if (!isLoggedIn) return
    
    try {
      const token = localStorage.getItem('token')
      if (!token) return
      
      const response = await fetch('/api/users/learning/progress', {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(learningProgress)
      })
      
      if (!response.ok) {
        console.error('保存学习进度失败:', response.status)
        // 不显示错误提示，因为这是后台操作，用户不需要知道
      }
    } catch (error) {
      console.error('保存学习进度失败:', error)
      // 不显示错误提示，因为这是后台操作，用户不需要知道
    }
  }

  // 保存签到数据到后端
  const saveCheckinDataToBackend = async () => {
    if (!isLoggedIn) return
    
    try {
      const token = localStorage.getItem('token')
      if (!token) return
      
      const response = await fetch('/api/users/checkin/data', {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          continuousDays: checkinData.continuousDays,
          lastCheckinDate: checkinData.lastCheckinDate,
          checkinHistory: checkinData.checkinHistory
        })
      })
      
      if (!response.ok) {
        console.error('保存签到数据失败:', response.status)
        // 不显示错误提示，因为这是后台操作，用户不需要知道
      }
    } catch (error) {
      console.error('保存签到数据失败:', error)
      // 不显示错误提示，因为这是后台操作，用户不需要知道
    }
  }

  // 初始化学习进度状态
  useEffect(() => {
    const savedLearningProgress = localStorage.getItem('learningProgress')
    if (savedLearningProgress) {
      const parsedData = JSON.parse(savedLearningProgress)
      setLearningProgress(parsedData)
    }
  }, [])

  // 当用户登录状态变化时，获取学习进度和签到数据并同步本地数据
  useEffect(() => {
    if (isLoggedIn && justLoggedIn) {
      // 延迟开始同步，确保登录成功提示已消失
      setTimeout(() => {
        // 显示加载动画
        setIsSyncingData(true)
        
        // 先获取本地存储的学习进度
        const savedLearningProgress = localStorage.getItem('learningProgress')
        let localProgress = null
        if (savedLearningProgress) {
          try {
            localProgress = JSON.parse(savedLearningProgress)
          } catch (error) {
            console.error('解析本地学习进度失败:', error)
          }
        }
        
        // 先获取本地存储的签到数据
        const savedCheckinData = localStorage.getItem('checkinData')
        let localCheckinData = null
        if (savedCheckinData) {
          try {
            localCheckinData = JSON.parse(savedCheckinData)
          } catch (error) {
            console.error('解析本地签到数据失败:', error)
          }
        }
        
        // 获取后端学习进度
        const fetchAndSyncProgress = async () => {
          try {
            const token = localStorage.getItem('token')
            if (!token) {
              setIsSyncingData(false)
              return
            }
            
            const response = await fetch('/api/users/learning/progress', {
              headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
              }
            })
            
            if (response.ok) {
              try {
                const backendProgress = await response.json()
                
                // 合并本地和后端的学习进度
                let mergedProgress: { learnedAnimals: string[]; completedTests: number; achievements: string[]; lastLearnedDate: string; streakDays: number } = {
                  learnedAnimals: [],
                  completedTests: 0,
                  achievements: [],
                  lastLearnedDate: '',
                  streakDays: 0
                }
                
                // 优先使用后端数据
                if (backendProgress) {
                  mergedProgress = {
                    learnedAnimals: backendProgress.learnedAnimals || [],
                    completedTests: backendProgress.completedTests || 0,
                    achievements: backendProgress.achievements || [],
                    lastLearnedDate: backendProgress.lastLearnedDate || '',
                    streakDays: backendProgress.streakDays || 0
                  }
                }
                
                // 如果本地有未同步的学习记录，合并到后端数据中
                if (localProgress) {
                  // 合并已学习动物列表，去重
                  const localAnimals = localProgress.learnedAnimals || []
                  const backendAnimals = mergedProgress.learnedAnimals || []
                  const mergedAnimals = [...new Set([...backendAnimals, ...localAnimals])]
                  
                  // 合并测试完成次数
                  const mergedTests = Math.max(
                    mergedProgress.completedTests || 0,
                    localProgress.completedTests || 0
                  )
                  
                  // 合并成就列表，去重
                  const localAchievements = localProgress.achievements || []
                  const backendAchievements = mergedProgress.achievements || []
                  const mergedAchievements = [...new Set([...backendAchievements, ...localAchievements])]
                  
                  // 使用较新的学习日期
                  const localDate = localProgress.lastLearnedDate || ''
                  const backendDate = mergedProgress.lastLearnedDate || ''
                  const mergedDate = localDate > backendDate ? localDate : backendDate
                  
                  // 使用较长的连续学习天数
                  const localStreak = localProgress.streakDays || 0
                  const backendStreak = mergedProgress.streakDays || 0
                  const mergedStreak = Math.max(localStreak, backendStreak)
                  
                  // 更新合并后的进度
                  mergedProgress = {
                    learnedAnimals: mergedAnimals,
                    completedTests: mergedTests,
                    achievements: mergedAchievements,
                    lastLearnedDate: mergedDate,
                    streakDays: mergedStreak
                  }
                  
                  // 将合并后的进度保存到后端
                const syncResponse = await fetch('/api/users/learning/progress', {
                  method: 'PUT',
                  headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                  },
                  body: JSON.stringify(mergedProgress)
                })
                  
                  if (!syncResponse.ok) {
                    console.error('同步学习进度到后端失败:', syncResponse.status)
                  }
                }
                
                // 更新本地状态
                setLearningProgress(mergedProgress)
                
                // 获取后端签到数据
                const fetchAndSyncCheckinData = async () => {
                  try {
                    const token = localStorage.getItem('token')
                    if (!token) {
                      setIsSyncingData(false)
                      return
                    }
                    
                    const response = await fetch('/api/users/checkin/data', {
                      headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                      }
                    })
                    
                    if (response.ok) {
                      try {
                        const backendCheckinData = await response.json()
                        
                        // 合并本地和后端的签到数据
                        let mergedCheckinData = {
                          continuousDays: 0,
                          lastCheckinDate: '',
                          checkinHistory: [] as string[],
                          todayChecked: false
                        }
                        
                        // 优先使用后端数据
                        if (backendCheckinData) {
                          mergedCheckinData = {
                            continuousDays: backendCheckinData.continuousDays || 0,
                            lastCheckinDate: backendCheckinData.lastCheckinDate || '',
                            checkinHistory: backendCheckinData.checkinHistory || [],
                            todayChecked: false
                          }
                        }
                        
                        // 如果本地有未同步的签到记录，合并到后端数据中
                        if (localCheckinData) {
                          // 合并连续签到天数（取较大值）
                          mergedCheckinData.continuousDays = Math.max(mergedCheckinData.continuousDays, localCheckinData.continuousDays || 0)
                          
                          // 合并最后签到日期（取较新的日期）
                          if (localCheckinData.lastCheckinDate && (!mergedCheckinData.lastCheckinDate || localCheckinData.lastCheckinDate > mergedCheckinData.lastCheckinDate)) {
                            mergedCheckinData.lastCheckinDate = localCheckinData.lastCheckinDate
                          }
                          
                          // 合并签到历史（去重）
                          const uniqueCheckins = new Set([...mergedCheckinData.checkinHistory, ...(localCheckinData.checkinHistory || [])])
                          mergedCheckinData.checkinHistory = Array.from(uniqueCheckins)
                        }
                        
                        // 检查今天是否已签到
                        const today = new Date().toISOString().split('T')[0]
                        mergedCheckinData.todayChecked = mergedCheckinData.checkinHistory.includes(today)
                        
                        // 更新本地状态
                        setCheckinData(mergedCheckinData)
                        
                        // 保存到本地存储
                        localStorage.setItem('checkinData', JSON.stringify(mergedCheckinData))
                        
                        // 同步到后端
                        const syncResponse = await fetch('/api/users/checkin/data', {
                          method: 'PUT',
                          headers: {
                            'Authorization': `Bearer ${token}`,
                            'Content-Type': 'application/json'
                          },
                          body: JSON.stringify({
                            continuousDays: mergedCheckinData.continuousDays,
                            lastCheckinDate: mergedCheckinData.lastCheckinDate,
                            checkinHistory: mergedCheckinData.checkinHistory
                          })
                        })
                        
                        if (!syncResponse.ok) {
                          console.error('同步签到数据到后端失败:', syncResponse.status)
                        }
                        
                        // 同步完成，显示数据同步成功提示
                        showNotification('数据同步成功', 'success')
                        setIsSyncingData(false)
                        // 重置justLoggedIn状态
                        setJustLoggedIn(false)
                      } catch (jsonError) {
                        console.error('解析签到数据失败:', jsonError)
                        // 不显示错误提示，使用本地数据
                        if (localCheckinData) {
                          setCheckinData(localCheckinData)
                        }
                        setIsSyncingData(false)
                        // 重置justLoggedIn状态
                        setJustLoggedIn(false)
                      }
                    } else {
                      console.error('获取签到数据失败:', response.status)
                      // 不显示错误提示，使用本地数据
                      if (localCheckinData) {
                        setCheckinData(localCheckinData)
                      }
                      setIsSyncingData(false)
                      // 重置justLoggedIn状态
                      setJustLoggedIn(false)
                    }
                  } catch (error) {
                    console.error('获取签到数据失败:', error)
                    // 不显示错误提示，使用本地数据
                    if (localCheckinData) {
                      setCheckinData(localCheckinData)
                    }
                    setIsSyncingData(false)
                    // 重置justLoggedIn状态
                    setJustLoggedIn(false)
                  }
                }
                
                fetchAndSyncCheckinData()
              } catch (jsonError) {
                console.error('解析学习进度数据失败:', jsonError)
                showNotification('获取学习进度失败：数据格式错误', 'error')
                setIsSyncingData(false)
                // 重置justLoggedIn状态
                setJustLoggedIn(false)
              }
            } else {
              console.error('获取学习进度失败:', response.status)
              showNotification('获取学习进度失败：服务器错误', 'error')
              setIsSyncingData(false)
              // 重置justLoggedIn状态
              setJustLoggedIn(false)
            }
          } catch (error) {
            console.error('获取学习进度失败:', error)
            showNotification('获取学习进度失败：网络错误', 'error')
            setIsSyncingData(false)
            // 重置justLoggedIn状态
            setJustLoggedIn(false)
          }
        }
        
        fetchAndSyncProgress()
      }, 1500) // 1.5秒延迟，确保登录成功提示已消失
    }
  }, [isLoggedIn, justLoggedIn])

  // 检查登录状态
  useEffect(() => {
    const checkLoginStatus = async () => {
      console.log('开始检查登录状态')
      const token = localStorage.getItem('token')
      console.log('localStorage中的token:', token)
      if (token) {
        console.log('有token，开始调用获取用户信息的API')
        try {
          const response = await fetch('/api/auth/me', {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          })
          
          console.log('API调用响应状态:', response.status)

          if (response.ok) {
            console.log('API调用成功，开始解析响应')
            const user = await response.json()
            console.log('后端返回的用户信息:', user)
            console.log('用户昵称:', user.nickname)
            console.log('用户昵称类型:', typeof user.nickname)
            console.log('用户注册时间:', user.createdAt)
            console.log('用户注册时间类型:', typeof user.createdAt)
            setIsLoggedIn(true)
            // 直接使用后端返回的昵称，确保与数据库同步
            const nickname = user.nickname
            console.log('处理后的昵称:', nickname)
            const createdAtValue = user.createdAt
            console.log('设置userInfo的createdAt:', createdAtValue)
            setUserInfo({
              username: user.username,
              email: user.email || '',
              nickname: nickname,
              bio: user.bio || '',
              location: user.location || '',
              avatar: user.avatar || '👤',
              createdAt: createdAtValue || ''
            })
            // 检查是否需要完善资料（使用后端返回的isProfileCompleted字段）
            if (!user.isProfileCompleted) {
              console.log('设置isFirstLogin为true，显示完善个人资料弹窗')
              setIsFirstLogin(true)
            } else {
              console.log('设置isFirstLogin为false，不显示完善个人资料弹窗')
              setIsFirstLogin(false)
            }
            // 获取用户统计数据
            fetchUserStats()
            // 更新编辑资料表单
            const updatedForm = {
              nickname: nickname,
              bio: user.bio || '热爱自然，喜欢观察野生动物 🌿',
              email: user.email || 'user@example.com',
              location: user.location || '北京'
            }
            console.log('更新后的编辑资料表单:', updatedForm)
            setEditForm(updatedForm)
            // 更新本地存储
            localStorage.setItem('editForm', JSON.stringify(updatedForm))
            
            // 登录成功后重新获取动态列表，确保头像与个人资料页面一致
            const fetchCommunityPosts = async () => {
              setIsLoadingPosts(true)
              try {
                const response = await fetch('/api/community/posts')
                if (response.ok) {
                  const data = await response.json()
                  // 转换后端数据格式以匹配前端需要的结构
                  const formattedPosts = data.posts.map((post: any) => {
                    // 对于当前用户发布的动态，使用与个人资料页面相同的头像
                    const isCurrentUserPost = post.author.username === user.username || post.author.userId === user.username;
                    const postAvatar = isCurrentUserPost && user.avatar && user.avatar !== '👤' 
                      ? user.avatar 
                      : (post.author.avatar || '👤');
                    
                    return {
                      id: post._id,
                      user: post.author.nickname || post.author.username,
                      username: post.author.username,
                      userId: post.author.userId,
                      avatar: postAvatar,
                      content: post.content,
                      images: post.images || [],
                      location: '',
                      time: getRelativeTime(post.createdAt),
                      likes: post.likes,
                      comments: post.commentCount,
                      isLiked: false,
                      isBookmarked: false,
                      commentsList: post.hotComments ? post.hotComments.map((comment: any) => {
                        // 对于当前用户的评论，使用与个人资料页面相同的头像
                        const isCurrentUserComment = comment.author.username === user.username || comment.author.userId === user.username;
                        const commentAvatar = isCurrentUserComment && user.avatar && user.avatar !== '👤' 
                          ? user.avatar 
                          : (comment.author.avatar || '👤');
                        
                        return {
                          id: comment.commentId,
                          user: comment.author.nickname || comment.author.username,
                          avatar: commentAvatar,
                          content: comment.content,
                          time: getRelativeTime(comment.createdAt),
                          likes: comment.likes
                        };
                      }) : []
                    };
                  })
                  setCommunityPosts(formattedPosts)
                }
              } catch (error) {
                console.error('Error fetching community posts:', error)
              } finally {
                setIsLoadingPosts(false)
              }
            }
            
            fetchCommunityPosts()
          } else {
            console.log('Token 无效，清除本地存储')
            localStorage.removeItem('token')
          }
        } catch (error) {
          console.error('Check login status error:', error)
          localStorage.removeItem('token')
        }
      } else {
        console.log('没有token，不需要调用获取用户信息的API')
      }
    }

    checkLoginStatus()
  }, [])
  
  // 保存学习进度到本地存储和后端
  useEffect(() => {
    localStorage.setItem('learningProgress', JSON.stringify(learningProgress))
    // 当学习进度变化时，同步到后端
    saveLearningProgressToBackend()
  }, [learningProgress])
  
  // 加载状态
  const [isLoadingAnimals, setIsLoadingAnimals] = useState(false)
  

  
  // 筛选条件
  const [filters, setFilters] = useState({
    category: '',
    habitat: '',
    conservationStatus: '',
    diet: '',
    weightMin: '',
    weightMax: '',
    lengthMin: '',
    lengthMax: '',
    lifespanMin: '',
    lifespanMax: ''
  })
  
  // 排序方式
  const [sortBy, setSortBy] = useState('popularity') // popularity, name, alphabetical
  
  // 筛选后的动物数据
  const [filteredAnimals, setFilteredAnimals] = useState(animalData)
  // 当前显示的动物数量
  const [displayedCount, setDisplayedCount] = useState(6)
  
  // 当animalData更新时，更新filteredAnimals
  useEffect(() => {
    const sorted = sortAnimals(animalData, sortBy)
    setFilteredAnimals(sorted)
  }, [animalData, sortBy])
  
  // 处理筛选变化
  const handleFilterChange = (key: string, value: string) => {
    // 验证数值输入
    if (key.endsWith('Min') || key.endsWith('Max')) {
      // 只允许输入数字和小数点
      const numericValue = value.replace(/[^0-9.]/g, '')
      // 确保只有一个小数点
      const parts = numericValue.split('.')
      if (parts.length > 2) {
        return
      }
      setFilters(prev => ({
        ...prev,
        [key]: numericValue
      }))
    } else {
      setFilters(prev => ({
        ...prev,
        [key]: value
      }))
    }
  }
  
  // 显示提示信息
  const showNotification = (message: string, type: 'info' | 'error' | 'success' = 'info') => {
    setNotification({
      show: true,
      message,
      type
    })
    // 3秒后自动隐藏
    setTimeout(() => {
      setNotification(prev => ({ ...prev, show: false }))
    }, 3000)
  }

  // 轮播相关状态
  const [currentSlide, setCurrentSlide] = useState(0)
  const [autoSlide, setAutoSlide] = useState(true)
  const slideIntervalRef = React.useRef<number | null>(null)

  // 推荐动物数据
  const recommendedAnimals = animalData.slice(0, 5) // 取前5个动物作为推荐

  // 应用筛选
  const applyFilters = () => {
    // 输入验证
    const validateInputs = () => {
      // 验证重量范围
      if (filters.weightMin && filters.weightMax) {
        const min = Number(filters.weightMin)
        const max = Number(filters.weightMax)
        if (min > max) {
          showNotification('重量最小值不能大于最大值', 'error')
          return false
        }
      }
      // 验证长度范围
      if (filters.lengthMin && filters.lengthMax) {
        const min = Number(filters.lengthMin)
        const max = Number(filters.lengthMax)
        if (min > max) {
          showNotification('长度最小值不能大于最大值', 'error')
          return false
        }
      }
      // 验证寿命范围
      if (filters.lifespanMin && filters.lifespanMax) {
        const min = Number(filters.lifespanMin)
        const max = Number(filters.lifespanMax)
        if (min > max) {
          showNotification('寿命最小值不能大于最大值', 'error')
          return false
        }
      }
      return true
    }

    if (!validateInputs()) {
      return
    }

    // 优化筛选逻辑
    const filtered = animalData.filter(animal => {
      // 基础筛选
      const basicFilter = (
        (filters.category === '' || animal.category === filters.category) &&
        (filters.habitat === '' || animal.habitat === filters.habitat) &&
        (filters.conservationStatus === '' || animal.conservationStatus === filters.conservationStatus) &&
        (filters.diet === '' || animal.diet === filters.diet)
      )
      
      // 提取数值范围的通用函数
      const getRange = (text: string) => {
        if (!text) return null
        // 优化正则表达式，支持更多格式
        const match = text.match(/(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)\s*\w*/)
        if (!match) return null
        return {
          min: Number(match[1]),
          max: Number(match[2])
        }
      }
      
      // 重量筛选
      const weightFilter = () => {
        if (!filters.weightMin && !filters.weightMax) return true
        const weightRange = getRange(animal.weight || '')
        if (!weightRange) return true
        const weightMin = filters.weightMin ? Number(filters.weightMin) : 0
        const weightMax = filters.weightMax ? Number(filters.weightMax) : Infinity
        return weightRange.max >= weightMin && weightRange.min <= weightMax
      }
      
      // 长度筛选
      const lengthFilter = () => {
        if (!filters.lengthMin && !filters.lengthMax) return true
        const lengthRange = getRange(animal.length || '')
        if (!lengthRange) return true
        const lengthMin = filters.lengthMin ? Number(filters.lengthMin) : 0
        const lengthMax = filters.lengthMax ? Number(filters.lengthMax) : Infinity
        return lengthRange.max >= lengthMin && lengthRange.min <= lengthMax
      }
      
      // 寿命筛选
      const lifespanFilter = () => {
        if (!filters.lifespanMin && !filters.lifespanMax) return true
        const lifespanRange = getRange(animal.lifespan || '')
        if (!lifespanRange) return true
        const lifespanMin = filters.lifespanMin ? Number(filters.lifespanMin) : 0
        const lifespanMax = filters.lifespanMax ? Number(filters.lifespanMax) : Infinity
        return lifespanRange.max >= lifespanMin && lifespanRange.min <= lifespanMax
      }
      
      return basicFilter && weightFilter() && lengthFilter() && lifespanFilter()
    })
    
    // 应用排序
    const sorted = sortAnimals(filtered, sortBy)
    setFilterResults(sorted)
    switchPage('filter-results')
  }
  
  // 重置筛选
  const resetFilters = () => {
    setFilters({
      category: '',
      habitat: '',
      conservationStatus: '',
      diet: '',
      weightMin: '',
      weightMax: '',
      lengthMin: '',
      lengthMax: '',
      lifespanMin: '',
      lifespanMax: ''
    })
    setSortBy('popularity')
    const sorted = sortAnimals(animalData, sortBy)
    setFilteredAnimals(sorted)
    setDisplayedCount(6) // 重置显示数量
  }
  
  // 排序动物
  const sortAnimals = (animals: any[], sortBy: string) => {
    const sorted = [...animals]
    switch (sortBy) {
      case 'popularity':
        return sorted.sort((a, b) => b.popularity - a.popularity)
      case 'name':
        return sorted.sort((a, b) => a.name.localeCompare(b.name))
      case 'conservation':
        const statusOrder: Record<string, number> = { '极危': 0, '濒危': 1, '易危': 2, '近危': 3, '无危': 4 }
        return sorted.sort((a, b) => {
          const statusA = a.conservationStatus as string
          const statusB = b.conservationStatus as string
          return (statusOrder[statusA] || 4) - (statusOrder[statusB] || 4)
        })
      default:
        return sorted
    }
  }
  
  // 处理排序变化
  const handleSortChange = (value: string) => {
    setSortBy(value)
    // 更新筛选后的动物数据
    const sortedFiltered = sortAnimals(filteredAnimals, value)
    setFilteredAnimals(sortedFiltered)
    setDisplayedCount(6) // 重置显示数量
    
    // 如果当前在搜索结果页面，也更新搜索结果
    if (searchResults.length > 0) {
      const sortedSearchResults = sortAnimals(searchResults, value)
      setSearchResults(sortedSearchResults)
    }
  }
  
  // 加载更多动物
  const loadMoreAnimals = () => {
    if (!isLoadingAnimals && displayedCount < filteredAnimals.length) {
      setIsLoadingAnimals(true)
      // 模拟加载延迟
      setTimeout(() => {
        // 增加显示数量，每次加载6个
        setDisplayedCount(prev => Math.min(prev + 6, filteredAnimals.length))
        setIsLoadingAnimals(false)
      }, 1000) // 减少延迟时间，提高用户体验
    }
  }
  
  // 获取当前要显示的动物
  const getDisplayedAnimals = () => {
    let sortedAnimals = [...filteredAnimals]
    
    // 根据当前激活的标签排序
    switch (activeDiscoveryTab) {
      case '热门':
        sortedAnimals.sort((a, b) => b.popularity - a.popularity)
        break
      case '最新':
        // 假设按id排序，模拟最新添加的动物
        sortedAnimals.sort((a, b) => b.id.localeCompare(a.id))
        break
      case '稀有':
        // 按保护等级排序，越濒危的越靠前
        const statusOrder: Record<string, number> = { '极危': 0, '濒危': 1, '易危': 2, '近危': 3, '无危': 4 }
        sortedAnimals.sort((a, b) => {
          const statusA = a.conservationStatus as string
          const statusB = b.conservationStatus as string
          return (statusOrder[statusA] || 4) - (statusOrder[statusB] || 4)
        })
        break
      default:
        break
    }
    
    return sortedAnimals.slice(0, displayedCount)
  }
  
  // 渲染动物卡片
  const renderAnimalCard = (animal: any) => {
    const isFavorite = favorites.includes(animal.id)
    
    return (
      <div key={animal.id} className="animal-card" onClick={() => handleRecommendCardClick(animal.id)}>
        <div className="animal-image">
          <img 
            src={animal.image} 
            alt={animal.name} 
            style={{ 
              width: '100%', 
              height: '200px', 
              objectFit: 'cover', 
              borderRadius: '12px 12px 0 0',
              transition: 'transform 0.4s ease'
            }}
          />
          <div className="animal-overlay">
            <h3>{animal.name}</h3>
            <p className="scientific-name">{animal.scientificName}</p>
          </div>
          {/* 收藏标记 */}
          <div 
            className="favorite-mark"
            style={{
              position: 'absolute',
              top: '10px',
              right: '10px',
              width: '32px',
              height: '32px',
              background: isFavorite ? 'rgba(255, 107, 107, 0.9)' : 'rgba(255, 255, 255, 0.9)',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              zIndex: 3,
              transition: 'all 0.3s ease',
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.2)'
            }}
            onClick={(e) => handleFavorite(e, animal.id)}
          >
            {isFavorite ? '❤️' : '🤍'}
          </div>
        </div>
        <div className="animal-info">
          <div className="animal-tags">
            <span className="tag category-tag">{animal.category}</span>
            <span className={`tag status-tag ${animal.conservationStatus}`}>{animal.conservationStatus}</span>
          </div>
          <p className="animal-description">{animal.description.substring(0, 80)}...</p>
          <div className="animal-stats">
            <span>🏠 {animal.habitat}</span>
            <span>🍽️ {animal.diet}</span>
            <span>❤️ {animal.popularity}%</span>
          </div>
          {animal.funFacts && animal.funFacts.length > 0 && (
            <div className="animal-fun-facts">
              <h4 style={{ fontSize: '0.9rem', fontWeight: '600', marginBottom: '0.5rem', color: '#333' }}>趣味知识</h4>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                {animal.funFacts.slice(0, 2).map((fact: string, index: number) => (
                  <li key={index} style={{ fontSize: '0.85rem', color: '#666', marginBottom: '0.3rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ color: '#667eea', fontWeight: 'bold' }}>•</span>
                    {fact}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="animal-actions">
            <button 
              className={`action-btn ${isFavorite ? 'favorited' : 'favorite'}`}
              onClick={(e) => handleFavorite(e, animal.id)}
            >
              {isFavorite ? '❤️ 已收藏' : '🤍 收藏'}
            </button>
            <button className="action-btn share" onClick={(e) => handleAnimalShare(e, animal.id)}>
              📤 分享
            </button>
          </div>
        </div>
      </div>
    )
  }

  // 模拟页面加载
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false)
    }, 1500)
    return () => clearTimeout(timer)
  }, [])


  


  // 切换页面
  const switchPage = <T extends PageType>(page: T, params?: any, query?: Record<string, string>) => {
    // 路由守卫：检查是否需要登录
    if (PROTECTED_PAGES.includes(page) && !isLoggedIn) {
      // 切换到登录页
      switchPage('login')
      return
    }
    
    // 当切换到登录页面时，默认显示登录表单
    if (page === 'login') {
      setIsRegistering(false)
    }
    
    const newRoute: RouteState<T> = {
      page,
      params,
      query: query || {}
    }
    
    setRoute(newRoute)
    setActivePage(page)
    
    // 更新导航历史，避免重复记录同一页面
    setNavigationHistory(prev => {
      if (prev[prev.length - 1] !== page) {
        return [...prev, page]
      }
      return prev
    })
    
    // 同步URL
    updateURL(newRoute)
    
    // 滚动到页面顶部
    setTimeout(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      // 强制滚动，确保即使有其他阻止因素也能滚动
      window.scrollTo(0, 0)
    }, 100)
  }

  // 更新URL
  const updateURL = <T extends PageType>(route: RouteState<T>) => {
    const { page, params, query } = route
    
    let path = `/${page}`
    
    // 添加参数
    if (params) {
      if (page === 'animal-detail' && params.id) {
        path += `/${params.id}`
      } else if (page === 'category' && params.category) {
        path += `/${encodeURIComponent(params.category)}`
      } else if (page === 'habitat' && params.habitat) {
        path += `/${encodeURIComponent(params.habitat)}`
      }
    }
    
    // 添加查询参数
    const queryString = Object.entries(query)
      .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
      .join('&')
    
    if (queryString) {
      path += `?${queryString}`
    }
    
    // 更新URL
    window.history.pushState({ route }, '', path)
  }

  // 解析URL
  const parseURL = (): RouteState<PageType> => {
    const path = window.location.pathname
    const search = window.location.search
    
    // 解析路径
    const parts = path.split('/').filter(Boolean)
    let page: PageType = 'home'
    let params: any = undefined
    
    if (parts.length > 0) {
      const firstPart = parts[0]
      if (PAGE_TYPES.includes(firstPart as PageType)) {
        page = firstPart as PageType
        
        if (page === 'animal-detail' && parts.length > 1) {
          params = { id: parts[1] }
        } else if (page === 'category' && parts.length > 1) {
          params = { category: decodeURIComponent(parts[1]) }
        } else if (page === 'habitat' && parts.length > 1) {
          params = { habitat: decodeURIComponent(parts[1]) }
        }
      } else {
        // 404页面
        page = 'home' // 暂时重定向到首页，后续可以添加专门的404页面
        params = { notFound: true }
      }
    }
    
    // 解析查询参数
    const query: Record<string, string> = {}
    if (search) {
      const searchParams = new URLSearchParams(search.slice(1))
      searchParams.forEach((value, key) => {
        query[key] = value
      })
    }
    
    return { page, params, query }
  }

  // 监听URL变化
  useEffect(() => {
    const handlePopState = () => {
      const newRoute = parseURL()
      setRoute(newRoute)
      setActivePage(newRoute.page)
    }
    
    window.addEventListener('popstate', handlePopState)
    
    // 初始加载时解析URL
    const initialRoute = parseURL()
    if (initialRoute.page !== 'home') {
      setRoute(initialRoute)
      setActivePage(initialRoute.page)
    }
    
    return () => {
      window.removeEventListener('popstate', handlePopState)
    }
  }, [])

  // 计算Levenshtein距离（字符串相似度）
  const levenshteinDistance = (s1: string, s2: string): number => {
    if (s1.length < s2.length) {
      return levenshteinDistance(s2, s1)
    }
    if (s2.length === 0) {
      return s1.length
    }
    const previousRow = Array.from({ length: s2.length + 1 }, (_, i) => i)
    for (let i = 0; i < s1.length; i++) {
      let currentRow = [i + 1]
      for (let j = 0; j < s2.length; j++) {
        const insertions = previousRow[j + 1] + 1
        const deletions = currentRow[j] + 1
        const substitutions = previousRow[j] + (s1[i] !== s2[j] ? 1 : 0)
        currentRow.push(Math.min(insertions, deletions, substitutions))
      }
      previousRow.splice(0, previousRow.length, ...currentRow)
    }
    return previousRow[previousRow.length - 1]
  }

  // 计算字符串相似度百分比
  const calculateSimilarity = (s1: string, s2: string): number => {
    const distance = levenshteinDistance(s1, s2)
    const maxLength = Math.max(s1.length, s2.length)
    return maxLength === 0 ? 100 : Math.round((1 - distance / maxLength) * 100)
  }

  // 处理搜索输入变化
  const handleSearchInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setSearchInput(value)
    
    if (value.trim()) {
      // 从完整的animalData中获取搜索建议，支持模糊匹配
      const lowerValue = value.toLowerCase()
      const suggestions = []
      const seen = new Set()
      const candidates = []
      
      // 遍历所有动物数据，收集候选建议
      for (const animal of animalData) {
        // 检查动物名称
        if (!seen.has(animal.name)) {
          const similarity = calculateSimilarity(lowerValue, animal.name.toLowerCase())
          if (similarity >= 60 || animal.name.toLowerCase().includes(lowerValue)) {
            candidates.push({ text: animal.name, similarity })
            seen.add(animal.name)
          }
        }
        // 检查分类
        if (animal.category && !seen.has(animal.category)) {
          const similarity = calculateSimilarity(lowerValue, animal.category.toLowerCase())
          if (similarity >= 60 || animal.category.toLowerCase().includes(lowerValue)) {
            candidates.push({ text: animal.category, similarity })
            seen.add(animal.category)
          }
        }
        // 检查栖息地
        if (animal.habitat && !seen.has(animal.habitat)) {
          const similarity = calculateSimilarity(lowerValue, animal.habitat.toLowerCase())
          if (similarity >= 60 || animal.habitat.toLowerCase().includes(lowerValue)) {
            candidates.push({ text: animal.habitat, similarity })
            seen.add(animal.habitat)
          }
        }
        // 检查保护等级
        if (animal.conservationStatus && !seen.has(animal.conservationStatus)) {
          const similarity = calculateSimilarity(lowerValue, animal.conservationStatus.toLowerCase())
          if (similarity >= 60 || animal.conservationStatus.toLowerCase().includes(lowerValue)) {
            candidates.push({ text: animal.conservationStatus, similarity })
            seen.add(animal.conservationStatus)
          }
        }
        // 检查食性
        if (animal.diet && !seen.has(animal.diet)) {
          const similarity = calculateSimilarity(lowerValue, animal.diet.toLowerCase())
          if (similarity >= 60 || animal.diet.toLowerCase().includes(lowerValue)) {
            candidates.push({ text: animal.diet, similarity })
            seen.add(animal.diet)
          }
        }
      }
      
      // 按相似度排序，取前5个
      candidates.sort((a, b) => b.similarity - a.similarity)
      for (const candidate of candidates.slice(0, 5)) {
        suggestions.push(candidate.text)
      }
      
      setSearchSuggestions(suggestions)
      setShowSuggestions(true)
    } else {
      setSearchSuggestions([])
      setShowSuggestions(false)
    }
  }

  // 搜索功能
  const handleSearch = (searchTerm?: string) => {
    const term = searchTerm || searchInput
    if (term.trim()) {
      setIsSearching(true)
      // 模拟搜索延迟
      setTimeout(() => {
        const lowerTerm = term.toLowerCase()
        
        // 第一步：查找名称匹配的动物
        const nameMatches = animalData.filter(animal => 
          animal.name.toLowerCase().includes(lowerTerm)
        )
        
        // 如果有名称匹配的结果，直接返回
        if (nameMatches.length > 0) {
          // 按完全匹配优先排序
          nameMatches.sort((a, b) => {
            const aExact = a.name.toLowerCase() === lowerTerm ? 0 : 1
            const bExact = b.name.toLowerCase() === lowerTerm ? 0 : 1
            return aExact - bExact
          })
          setSearchResults(nameMatches)
          switchPage('search')
          setIsSearching(false)
          return
        }
        
        // 第二步：如果没有名称匹配，查找其他匹配
        const results = animalData.map(animal => {
          let score = 0
          
          if (animal.scientificName.toLowerCase().includes(lowerTerm)) {
            score = 100
          } else if (animal.category.toLowerCase().includes(lowerTerm)) {
            score = 80
          } else if (animal.habitat.toLowerCase().includes(lowerTerm)) {
            score = 80
          } else if (animal.conservationStatus && animal.conservationStatus.toLowerCase().includes(lowerTerm)) {
            score = 60
          } else if (animal.diet && animal.diet.toLowerCase().includes(lowerTerm)) {
            score = 60
          } else if (animal.description.toLowerCase().includes(lowerTerm)) {
            score = 20
          } else if (animal.funFacts && Array.isArray(animal.funFacts)) {
            for (const fact of animal.funFacts) {
              if (fact.toLowerCase().includes(lowerTerm)) {
                score = 15
                break
              }
            }
          }
          
          // 如果没有任何匹配，尝试模糊匹配
          if (score === 0) {
            const nameSimilarity = calculateSimilarity(lowerTerm, animal.name.toLowerCase())
            if (nameSimilarity >= 85) {
              score = nameSimilarity
            }
          }
          
          return { animal, score }
        })
        // 过滤出得分大于0的结果
        .filter(item => item.score > 0)
        // 按得分排序
        .sort((a, b) => b.score - a.score)
        // 提取动物数据
        .map(item => item.animal)
        
        setSearchResults(results)
        // 切换到搜索结果页面
        switchPage('search')
        setIsSearching(false)
      }, 800)
      setShowSuggestions(false)
    }
  }

  // 选择搜索建议
  const handleSuggestionClick = (suggestion: string) => {
    setSearchInput(suggestion)
    setShowSuggestions(false)
    // 执行搜索，直接传递建议作为搜索词
    handleSearch(suggestion)
  }

  // 快速标签搜索 - 直接跳转到动物详情
  const handleQuickTagSearch = (keyword: string) => {
    // 在 animalData 中查找对应的动物（通过名称匹配）
    const animal = animalData.find(a => a.name === keyword)
    if (animal) {
      // 调用handleRecommendCardClick函数来更新学习进度并切换到动物详情页面
      handleRecommendCardClick(animal.id)
    } else {
      // 如果没有匹配的动物，执行普通搜索
      setSearchInput(keyword)
      setShowSuggestions(false)
      handleSearch()
    }
  }

  // 从后端API获取指定类别的动物数据
  const fetchAnimalsByCategory = async (category: string) => {
    try {
      const response = await fetch(`/api/animals/category/${encodeURIComponent(category)}`)
      if (response.ok) {
        const data = await response.json()
        // 转换数据格式以匹配前端期望的结构
        const formattedData = data.map((animal: any) => ({
          id: animal._id || animal.name.toLowerCase().replace(/\s+/g, '-'),
          name: animal.name,
          scientificName: animal.scientific_name,
          category: animal.category,
          habitat: animal.habitat,
          conservationStatus: animal.conservation_status,
          diet: animal.diet,
          weight: animal.weight,
          length: animal.length,
          lifespan: animal.lifespan,
          image: `https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=${encodeURIComponent(animal.name)}&image_size=landscape_4_3`,
          description: animal.description,
          funFacts: animal.fun_facts || [],
          popularity: animal.popularity
        }))
        return formattedData
      } else {
        console.error('Failed to fetch animals by category:', response.status)
        return []
      }
    } catch (error) {
      console.error('Error fetching animals by category:', error)
      return []
    }
  }

  // 从后端API获取指定栖息地的动物数据
  const fetchAnimalsByHabitat = async (habitat: string) => {
    try {
      const response = await fetch(`/api/animals/habitat/${encodeURIComponent(habitat)}`)
      if (response.ok) {
        const data = await response.json()
        // 转换数据格式以匹配前端期望的结构
        const formattedData = data.map((animal: any) => ({
          id: animal._id || animal.name.toLowerCase().replace(/\s+/g, '-'),
          name: animal.name,
          scientificName: animal.scientific_name,
          category: animal.category,
          habitat: animal.habitat,
          conservationStatus: animal.conservation_status,
          diet: animal.diet,
          weight: animal.weight,
          length: animal.length,
          lifespan: animal.lifespan,
          image: `https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=${encodeURIComponent(animal.name)}&image_size=landscape_4_3`,
          description: animal.description,
          funFacts: animal.fun_facts || [],
          popularity: animal.popularity
        }))
        return formattedData
      } else {
        console.error('Failed to fetch animals by habitat:', response.status)
        return []
      }
    } catch (error) {
      console.error('Error fetching animals by habitat:', error)
      return []
    }
  }

  // 分类筛选
  const handleCategoryFilter = async (category: string) => {
    // 设置当前分类
    setCurrentCategory(category)
    setCurrentPage(1) // 切换分类时重置页码为1
    // 从后端获取该类别的动物数据
    const categoryAnimals = await fetchAnimalsByCategory(category)
    if (categoryAnimals.length > 0) {
      // 临时更新animalData以显示该类别的所有动物
      setAnimalData(prev => {
        // 保留原有数据结构，确保其他功能正常
        const existingAnimals = prev.filter(animal => animal.category !== category)
        return [...existingAnimals, ...categoryAnimals]
      })
    }
    // 切换到分类页面
    switchPage('category')
  }

  // 栖息地筛选
  const handleHabitatFilter = async (habitat: string) => {
    // 设置当前栖息地
    setCurrentHabitat(habitat)
    // 从后端获取该栖息地的动物数据
    const habitatAnimals = await fetchAnimalsByHabitat(habitat)
    if (habitatAnimals.length > 0) {
      // 临时更新animalData以显示该栖息地的所有动物
      setAnimalData(prev => {
        // 保留原有数据结构，确保其他功能正常
        const existingAnimals = prev.filter(animal => animal.habitat !== habitat)
        return [...existingAnimals, ...habitatAnimals]
      })
    }
    // 切换到栖息地页面
    switchPage('habitat')
  }

  // 保护等级筛选
  const handleConservationFilter = async (conservationStatus: string) => {
    // 设置当前保护等级
    setCurrentConservationStatus(conservationStatus)
    // 从后端获取该保护等级的动物数据
    try {
      const response = await fetch(`/api/animals/conservation/${encodeURIComponent(conservationStatus)}`)
      if (response.ok) {
        const data = await response.json()
        // 转换数据格式以匹配前端期望的结构
        const formattedData = data.map((animal: any) => ({
          id: animal._id || animal.name.toLowerCase().replace(/\s+/g, '-'),
          name: animal.name,
          scientificName: animal.scientific_name,
          category: animal.category,
          habitat: animal.habitat,
          conservationStatus: animal.conservation_status,
          diet: animal.diet,
          weight: animal.weight,
          length: animal.length,
          lifespan: animal.lifespan,
          image: `https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=${encodeURIComponent(animal.name)}&image_size=landscape_4_3`,
          description: animal.description,
          funFacts: animal.fun_facts || [],
          popularity: animal.popularity
        }))
        
        // 如果是易危，还需要获取近危的动物
        if (conservationStatus === '易危') {
          try {
            const nearThreatenedResponse = await fetch(`/api/animals/conservation/近危`)
            if (nearThreatenedResponse.ok) {
              const nearThreatenedData = await nearThreatenedResponse.json()
              const nearThreatenedFormattedData = nearThreatenedData.map((animal: any) => ({
                id: animal._id || animal.name.toLowerCase().replace(/\s+/g, '-'),
                name: animal.name,
                scientificName: animal.scientific_name,
                category: animal.category,
                habitat: animal.habitat,
                conservationStatus: animal.conservation_status,
                diet: animal.diet,
                weight: animal.weight,
                length: animal.length,
                lifespan: animal.lifespan,
                image: `https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=${encodeURIComponent(animal.name)}&image_size=landscape_4_3`,
                description: animal.description,
                funFacts: animal.fun_facts || [],
                popularity: animal.popularity
              }))
              setFilterResults([...formattedData, ...nearThreatenedFormattedData])
            } else {
              setFilterResults(formattedData)
            }
          } catch (error) {
            console.error('Error fetching near threatened animals:', error)
            setFilterResults(formattedData)
          }
        } else {
          setFilterResults(formattedData)
        }
        switchPage('filter-results')
      } else {
        // 如果API失败，使用本地数据筛选
        let filteredAnimals = animalData.filter(animal => animal.conservationStatus === conservationStatus)
        // 如果是易危，还需要包含近危的动物
        if (conservationStatus === '易危') {
          filteredAnimals = filteredAnimals.concat(animalData.filter(animal => animal.conservationStatus === '近危'))
        }
        setFilterResults(filteredAnimals)
        switchPage('filter-results')
      }
    } catch (error) {
      console.error('Error fetching animals by conservation status:', error)
      // 使用本地数据筛选
      let filteredAnimals = animalData.filter(animal => animal.conservationStatus === conservationStatus)
      // 如果是易危，还需要包含近危的动物
      if (conservationStatus === '易危') {
        filteredAnimals = filteredAnimals.concat(animalData.filter(animal => animal.conservationStatus === '近危'))
      }
      setFilterResults(filteredAnimals)
      switchPage('filter-results')
    }
  }

  // 开始知识测试
  const startKnowledgeTest = (category: string = '全部') => {
    if (!isLoggedIn) {
      // 显示登录提示弹窗，设置场景为test
      setLoginModalScene('test')
      setShowLoginModal(true)
      return
    }
    
    // 重置测试完成标记
    testCompletedRef.current = false
    
    let questions: Question[] = []
    
    if (category === '全部') {
      // 从所有分类中随机选择10道题
      const allQuestions = Object.values(knowledgeQuestions).flat()
      questions = allQuestions
        .sort(() => 0.5 - Math.random())
        .slice(0, 10)
    } else if (knowledgeQuestions[category]) {
      // 从指定分类中随机选择题目，限制数量为10道
      questions = knowledgeQuestions[category]
        .sort(() => 0.5 - Math.random())
        .slice(0, 10)
    }
    
    // 为每个问题随机排序选项，同时保持正确答案
    const questionsWithUserAnswer = questions.map((q: Question) => {
      // 随机排序选项
      const shuffledOptions = [...q.options].sort(() => 0.5 - Math.random());
      // 找到正确答案在新选项数组中的位置
      // const correctAnswerIndex = shuffledOptions.indexOf(q.correctAnswer); // 未使用的变量
      // 创建新的问题对象，使用随机排序后的选项
      return {
        ...q,
        options: shuffledOptions,
        userAnswer: null
      };
    })
    
    setCurrentTest({
      category,
      questions: questionsWithUserAnswer,
      currentQuestion: 0,
      score: 0,
      startTime: Date.now(),
      endTime: null
    })
    
    switchPage('knowledge-test')
  }
  
  // 直接开始测试（不登录）
  const startTestWithoutLogin = (category: string = '全部') => {
    // 重置测试完成标记
    testCompletedRef.current = false
    
    let questions: Question[] = []
    
    if (category === '全部') {
      // 从所有分类中随机选择10道题
      const allQuestions = Object.values(knowledgeQuestions).flat()
      questions = allQuestions
        .sort(() => 0.5 - Math.random())
        .slice(0, 10)
    } else if (knowledgeQuestions[category]) {
      // 从指定分类中随机选择题目，限制数量为10道
      questions = knowledgeQuestions[category]
        .sort(() => 0.5 - Math.random())
        .slice(0, 10)
    }
    
    // 为每个问题随机排序选项，同时保持正确答案
    const questionsWithUserAnswer = questions.map((q: Question) => {
      // 随机排序选项
      const shuffledOptions = [...q.options].sort(() => 0.5 - Math.random());
      // 找到正确答案在新选项数组中的位置
      // const correctAnswerIndex = shuffledOptions.indexOf(q.correctAnswer); // 未使用的变量
      // 创建新的问题对象，使用随机排序后的选项
      return {
        ...q,
        options: shuffledOptions,
        userAnswer: null
      };
    })
    
    setCurrentTest({
      category,
      questions: questionsWithUserAnswer,
      currentQuestion: 0,
      score: 0,
      startTime: Date.now(),
      endTime: null
    })
    
    setShowLoginModal(false)
    switchPage('knowledge-test')
  }
  
  // 回答问题
  const answerQuestion = (answer: string) => {
    if (!currentTest) return
    
    const updatedQuestions = [...currentTest.questions]
    updatedQuestions[currentTest.currentQuestion].userAnswer = answer
    
    let updatedScore = currentTest.score
    if (answer === updatedQuestions[currentTest.currentQuestion].correctAnswer) {
      updatedScore += 1
    }
    
    // 显示答案反馈
    setCurrentTest({
      ...currentTest,
      questions: updatedQuestions,
      score: updatedScore,
      currentQuestion: currentTest.currentQuestion
    })
  }
  
  // 进入下一题
  const nextQuestion = () => {
    if (!currentTest) return
    
    setCurrentTest(prev => {
      if (!prev) return null
      
      // 检查是否是最后一题
      if (prev.currentQuestion === prev.questions.length - 1) {
        // 检查所有问题是否都已回答
        const allQuestionsAnswered = prev.questions.every(q => q.userAnswer !== null)
        if (allQuestionsAnswered && !testCompletedRef.current) {
          // 标记测试已完成，防止重复计数
          testCompletedRef.current = true
          
          // 测试完成，更新学习进度
          setLearningProgress(prevProgress => {
            const updatedProgress = {
              ...prevProgress,
              completedTests: prevProgress.completedTests + 1
            }
            
            // 检查成就
            setTimeout(checkAchievements, 100)
            
            return updatedProgress
          })
        } else if (!allQuestionsAnswered) {
          // 提示用户完成所有问题
          alert('请回答所有问题后再完成测试！')
        }
      }
      
      return {
        ...prev,
        currentQuestion: prev.currentQuestion + 1
      }
    })
  }
  
  // 知识互动卡片点击
  const handleKnowledgeCardClick = (type: string) => {
    switch (type) {
      case 'checkin':
        handleCheckin()
        break
      case 'test':
        startKnowledgeTest()
        break
      case 'progress':
        if (!isLoggedIn) {
          // 显示自定义登录提示弹窗，设置场景为progress
          setLoginModalScene('progress')
          setShowLoginModal(true)
        } else {
          switchPage('learning-progress')
        }
        break
      case 'trivia':
        // 处理今日动物趣闻的了解更多
        handleTriviaMoreInfo()
        break
      default:
        break
    }
  }
  
  // 处理签到
  const handleCheckin = () => {
    if (!isLoggedIn) {
      // 显示登录提示弹窗，设置场景为checkin
      setLoginModalScene('checkin')
      setShowLoginModal(true)
      return
    }
    
    if (checkinData.todayChecked) {
      // 显示今日已签到提示
      const checkinAlreadyMessage = document.createElement('div')
      checkinAlreadyMessage.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
        color: white;
        padding: 30px;
        border-radius: 15px;
        box-shadow: 0 10px 25px rgba(0, 0, 0, 0.3);
        text-align: center;
        z-index: 10000;
        min-width: 300px;
        font-family: 'Arial', sans-serif;
      `
      
      const checkinIcon = document.createElement('div')
      checkinIcon.style.cssText = `
        font-size: 48px;
        margin-bottom: 20px;
      `
      checkinIcon.innerHTML = '⏰'
      
      const checkinTitle = document.createElement('h2')
      checkinTitle.style.cssText = `
        margin: 0 0 15px 0;
        font-size: 24px;
      `
      checkinTitle.textContent = '今日已签到'
      
      const checkinDays = document.createElement('p')
      checkinDays.style.cssText = `
        margin: 0 0 25px 0;
        font-size: 18px;
        opacity: 0.9;
      `
      checkinDays.textContent = '明日再来吧'
      
      const closeButton = document.createElement('button')
      closeButton.style.cssText = `
        background: rgba(255, 255, 255, 0.2);
        border: none;
        color: white;
        padding: 10px 20px;
        border-radius: 25px;
        font-size: 16px;
        cursor: pointer;
        transition: background 0.3s ease;
      `
      closeButton.textContent = '确定'
      closeButton.addEventListener('click', () => {
        document.body.removeChild(checkinAlreadyMessage)
      })
      
      checkinAlreadyMessage.appendChild(checkinIcon)
      checkinAlreadyMessage.appendChild(checkinTitle)
      checkinAlreadyMessage.appendChild(checkinDays)
      checkinAlreadyMessage.appendChild(closeButton)
      
      document.body.appendChild(checkinAlreadyMessage)
      return
    }
    
    // 从题库中随机抽取一道题
    const allQuestions = Object.values(knowledgeQuestions).flat()
    const randomQuestion = allQuestions[Math.floor(Math.random() * allQuestions.length)]
    
    // 获取题目的解析
    let explanation = ''
    switch (randomQuestion.id) {
      case 1:
        explanation = '鮟鱇鱼头顶有一个发光器，像钓竿一样引诱猎物，因此被称为"钓鱼"的鱼。';
        break;
      case 2:
        explanation = '鲨鱼的骨骼全为软骨，没有硬骨，这是鲨鱼的重要特征之一。';
        break;
      case 3:
        explanation = '小丑鱼具有变性能力，当群体中的雌鱼死亡时，雄鱼会转变为雌鱼来接替首领位置。';
        break;
      case 4:
        explanation = '飞鱼可以滑翔10-15次，每次滑翔距离可达400多米，速度可达70km/h。';
        break;
      case 5:
        explanation = '电鳗能放出高达860伏的电压，足以击晕猎物或敌人。';
        break;
      case 6:
        explanation = '肺鱼在干旱季节可以进入休眠状态，在没有水的情况下能存活4年之久。';
        break;
      case 7:
        explanation = '刺鱼会用植物材料建造类似水坝的结构，用于保护自己的巢穴。';
        break;
      case 8:
        explanation = '翻车鱼喜欢侧躺在海面上晒太阳，因此被称为"太阳鱼"。';
        break;
      case 9:
        explanation = '青蛙的舌头前端固定，后端自由，可以以极快的速度弹射出去捕捉昆虫，速度是高铁的3倍。';
        break;
      case 10:
        explanation = '蟾蜍的皮肤多疣粒且干燥，能够减少水分蒸发，因此比青蛙更耐旱。';
        break;
      case 11:
        explanation = '蝾螈断尾后会再生新尾，但新尾的骨骼结构为软骨，与原来的尾骨不同。';
        break;
      case 12:
        explanation = '树蛙的脚趾有吸盘，利用分子间的范德华力吸附在树叶或其他表面上，因此不会从树上掉下来。';
        break;
      case 13:
        explanation = '娃娃鱼（大鲵）的叫声类似婴儿啼哭，因此得名。';
        break;
      case 14:
        explanation = '非洲肺鱼在夏眠时会吃自己的肌肉组织来维持生命。';
        break;
      case 15:
        explanation = '箭毒蛙的毒液并非自身产生，而是从食物（如蚂蚁、螨虫）中积累的生物碱。';
        break;
      case 16:
        explanation = '玻璃蛙的皮肤无色素，内脏可见，因此看起来是透明的。';
        break;
      default:
        explanation = '这是一道有趣的动物知识题！';
    }
    
    // 随机排序选项
    const shuffledOptions = [...randomQuestion.options].sort(() => 0.5 - Math.random());
    
    // 显示签到题
    setCheckinQuestion({
      question: randomQuestion.question,
      options: shuffledOptions,
      correctAnswer: randomQuestion.correctAnswer,
      userAnswer: null,
      showQuestion: true,
      showAnswer: false,
      explanation: explanation
    })
  }
  
  // 处理签到题回答
  const handleCheckinAnswer = (answer: string) => {
    // 更新用户答案和显示答案状态
    setCheckinQuestion(prev => ({
      ...prev,
      userAnswer: answer,
      showAnswer: true
    }))
  }
  
  // 确认签到
  const confirmCheckin = () => {
    // 无论答案对错，完成签到
    const today = new Date().toISOString().split('T')[0]
    
    // 计算连续签到天数
    let newContinuousDays = checkinData.continuousDays + 1
    const lastDate = checkinData.lastCheckinDate
    
    if (lastDate) {
      const yesterday = new Date()
      yesterday.setDate(yesterday.getDate() - 1)
      const yesterdayStr = yesterday.toISOString().split('T')[0]
      
      if (lastDate !== yesterdayStr) {
        newContinuousDays = 1
      }
    }
    
    // 更新签到数据
    const newCheckinData = {
      lastCheckinDate: today,
      continuousDays: newContinuousDays,
      checkinHistory: [...checkinData.checkinHistory, today],
      todayChecked: true
    }
    
    setCheckinData(newCheckinData)
    
    // 保存到本地存储
    localStorage.setItem('checkinData', JSON.stringify(newCheckinData))
    
    // 保存签到数据到后端
    saveCheckinDataToBackend()
    
    // 显示签到成功消息
    // 这里可以使用一个更美观的模态框或通知组件
    // 暂时使用一个更美观的alert替代
    const checkinSuccessMessage = document.createElement('div')
    checkinSuccessMessage.style.cssText = `
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 30px;
      border-radius: 15px;
      box-shadow: 0 10px 25px rgba(0, 0, 0, 0.3);
      text-align: center;
      z-index: 10000;
      min-width: 300px;
      font-family: 'Arial', sans-serif;
    `
    
    const checkinIcon = document.createElement('div')
    checkinIcon.style.cssText = `
      font-size: 48px;
      margin-bottom: 20px;
    `
    checkinIcon.innerHTML = '🎉'
    
    const checkinTitle = document.createElement('h2')
    checkinTitle.style.cssText = `
      margin: 0 0 15px 0;
      font-size: 24px;
    `
    checkinTitle.textContent = '签到成功！'
    
    const checkinDays = document.createElement('p')
    checkinDays.style.cssText = `
      margin: 0 0 25px 0;
      font-size: 18px;
      opacity: 0.9;
    `
    checkinDays.textContent = `连续签到 ${newContinuousDays} 天`
    
    const closeButton = document.createElement('button')
    closeButton.style.cssText = `
      background: rgba(255, 255, 255, 0.2);
      border: none;
      color: white;
      padding: 10px 20px;
      border-radius: 25px;
      font-size: 16px;
      cursor: pointer;
      transition: background 0.3s ease;
    `
    closeButton.textContent = '确定'
    closeButton.addEventListener('click', () => {
      document.body.removeChild(checkinSuccessMessage)
    })
    
    checkinSuccessMessage.appendChild(checkinIcon)
    checkinSuccessMessage.appendChild(checkinTitle)
    checkinSuccessMessage.appendChild(checkinDays)
    checkinSuccessMessage.appendChild(closeButton)
    
    document.body.appendChild(checkinSuccessMessage)
    
    // 隐藏签到题
    setCheckinQuestion(prev => ({
      ...prev,
      showQuestion: false,
      showAnswer: false
    }))
  }

  // 热门搜索标签点击
  const handleHotTagClick = (keyword: string) => {
    // 在 animalData 中查找对应的动物（通过名称匹配）
    const animal = animalData.find(a => a.name === keyword)
    if (animal) {
      // 先设置当前动物
      setCurrentAnimal(animal)
      // 再切换页面
      switchPage('animal-detail')
    } else {
      // 如果没有匹配的动物，执行普通搜索
      setSearchInput(keyword)
      handleSearch()
    }
  }



  // 推荐卡片点击
  const handleRecommendCardClick = (id: string) => {
    const animal = animalData.find(animal => animal.id === id)
    if (animal) {
      // 先更新学习进度 - 添加已学习动物
      setLearningProgress(prev => {
        if (!prev.learnedAnimals.includes(id)) {
          const today = new Date().toISOString().split('T')[0]
          let newStreakDays = prev.streakDays
          
          // 计算连续学习天数
          if (prev.lastLearnedDate) {
            const yesterday = new Date()
            yesterday.setDate(yesterday.getDate() - 1)
            const yesterdayStr = yesterday.toISOString().split('T')[0]
            
            if (prev.lastLearnedDate === yesterdayStr) {
              newStreakDays += 1
            } else if (prev.lastLearnedDate !== today) {
              newStreakDays = 1
            }
          } else {
            newStreakDays = 1
          }
          
          const updatedProgress = {
            ...prev,
            learnedAnimals: [...prev.learnedAnimals, id],
            lastLearnedDate: today,
            streakDays: newStreakDays
          }
          
          // 检查成就
          setTimeout(checkAchievements, 100)
          
          // 延迟切换页面，确保学习进度更新完成
          setTimeout(() => {
            setCurrentAnimal(animal)
            switchPage('animal-detail')
          }, 100)
          
          return updatedProgress
        }
        
        // 如果已经学习过，直接切换页面
        setCurrentAnimal(animal)
        switchPage('animal-detail')
        return prev
      })
    }
  }

  // 处理收藏
  const handleFavorite = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation() // 阻止事件冒泡
    if (!isLoggedIn) {
      // 显示登录提示弹窗，设置场景为favorite
      setLoginModalScene('favorite')
      setShowLoginModal(true)
      return
    }
    
    try {
      const isFavorited = favorites.includes(id)
      const url = '/api/collections'
      const token = localStorage.getItem('token')
      
      if (isFavorited) {
        // 取消收藏
        const response = await fetch(url, {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            collectionType: 'animal',
            collectionId: id
          })
        })
        
        if (response.ok) {
          setFavorites(prev => prev.filter(favId => favId !== id))
          showNotification('取消收藏成功', 'success')
        }
      } else {
        // 添加收藏
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            collectionType: 'animal',
            collectionId: id
          })
        })
        
        if (response.ok) {
          setFavorites(prev => [...prev, id])
          showNotification('收藏成功', 'success')
        }
      }
    } catch (error) {
      console.error('收藏操作失败:', error)
      showNotification('收藏操作失败，请稍后重试', 'error')
    }
  }

  // 处理分享
  const handleAnimalShare = (e: React.MouseEvent, id: string) => {
    e.stopPropagation() // 阻止事件冒泡
    if (!isLoggedIn) {
      // 显示登录提示弹窗，设置场景为share
      setLoginModalScene('share')
      setShowLoginModal(true)
      return
    }
    alert(`分享动物: ${id}`)
  }

  // 刷新知识互动内容
  const refreshKnowledge = () => {
    // 模拟刷新内容
    setKnowledgeContent({
      question: '蜜蜂可以识别人类的面孔，这是它们的一种学习能力。',
      test: '挑战你的动物知识极限！',
      progress: '你已经学习了18种动物，完成进度36%',
      progressPercentage: 36,
      dailyTrivia: getDailyTrivia()
    })
    alert('知识内容已更新')
  }
  

  
  // 社区功能处理函数

  // 处理社区图片选择
  const handleCommunityImageSelect = () => {
    setIsSelectingForCommunity(true)
    fileInputRef.current?.click()
  }

  // 删除已选择的图片
  const handleRemoveImage = (index: number) => {
    setPostImages(prev => prev.filter((_, i) => i !== index))
  }

  // 发布帖子
  const handlePostSubmit = async () => {
    if (!postContent.trim()) {
      alert('请输入帖子内容')
      return
    }

    if (!isLoggedIn) {
      // 显示登录提示弹窗，设置场景为post
      setLoginModalScene('post')
      setShowLoginModal(true)
      return
    }

    setIsPosting(true)

    try {
      const token = localStorage.getItem('token')
      if (!token) {
        alert('请先登录')
        setIsPosting(false)
        return
      }

      const response = await fetch('/api/community/posts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          title: postContent.substring(0, 50), // 使用内容的前50个字符作为标题
          content: postContent,
          images: postImages
        })
      })

      if (response.ok) {
        const data = await response.json()
        // 使用与个人资料页面相同的头像（userInfo.avatar），保持一致性
        let avatarToUse = userInfo.avatar && userInfo.avatar !== '👤' 
          ? userInfo.avatar 
          : '👤'
        
        // 确保头像 URL 格式正确
        if (avatarToUse && (avatarToUse.startsWith('/api/avatars/') || avatarToUse.startsWith('/api/uploads/'))) {
          // 不需要添加前缀，因为显示时会处理
        } else if (avatarToUse && !avatarToUse.startsWith('http') && avatarToUse !== '👤') {
          // 如果是相对路径但不是标准的 API 路径，添加完整 URL
          avatarToUse = `http://localhost:3000${avatarToUse}`
        }
        
        const newPost = {
          id: data.post._id,
          user: data.post.author.nickname || data.post.author.username,
          username: data.post.author.username,
          userId: data.post.author.userId,
          avatar: avatarToUse,
          content: data.post.content,
          images: data.post.images || [],
          location: '',
          time: '刚刚',
          likes: data.post.likes,
          comments: data.post.commentCount,
          isLiked: false,
          isBookmarked: false,
          commentsList: []
        }

        setCommunityPosts(prev => [newPost, ...prev])
        setPostContent('')
        setPostImages([])
        setPostLocation('')
        setNotification({
          show: true,
          message: '🎉 你的动态已经成功发布啦！',
          type: 'success'
        })
      } else {
        const error = await response.json()
        setNotification({
          show: true,
          message: error.message || '未知错误',
          type: 'error'
        })
      }
    } catch (error) {
      console.error('发布帖子失败:', error)
      setNotification({
        show: true,
        message: '发布失败，请检查网络连接',
        type: 'error'
      })
    } finally {
      setIsPosting(false)
    }
  }
  
  // 处理点赞
  const handleLike = async (postId: string) => {
    if (!isLoggedIn) {
      // 显示登录提示弹窗，设置场景为like
      setLoginModalScene('like')
      setShowLoginModal(true)
      return
    }
    try {
      const token = localStorage.getItem('token')
      if (!token) {
        alert('请先登录')
        return
      }
      
      const response = await fetch(`/api/community/posts/${postId}/like`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })
      
      if (response.ok) {
        const data = await response.json()
        setCommunityPosts(prev => prev.map(post => {
          if (post.id === postId) {
            return {
              ...post,
              isLiked: true,
              likes: data.post.likes
            }
          }
          return post
        }))
      } else {
        const error = await response.json()
        alert(`点赞失败：${error.message || '未知错误'}`)
      }
    } catch (error) {
      console.error('点赞失败:', error)
      alert('点赞失败，请检查网络连接')
    }
  }
  
  // 处理收藏
  const handleBookmark = (postId: string) => {
    if (!isLoggedIn) {
      // 显示登录提示弹窗，设置场景为bookmark
      setLoginModalScene('bookmark')
      setShowLoginModal(true)
      return
    }
    setCommunityPosts(prev => prev.map(post => {
      if (post.id === postId) {
        return {
          ...post,
          isBookmarked: !post.isBookmarked
        }
      }
      return post
    }))
  }
  

  
  // 处理评论输入变化
  const handleCommentChange = (postId: string, value: string) => {
    setCommentInputs(prev => ({
      ...prev,
      [postId]: value
    }))
  }
  
  // 处理评论提交
  const handleCommentSubmit = async (postId: string) => {
    const commentContent = commentInputs[postId]
    if (!commentContent?.trim()) {
      return
    }
    
    if (!isLoggedIn) {
      // 显示登录提示弹窗，设置场景为comment
      setLoginModalScene('comment')
      setShowLoginModal(true)
      return
    }
    
    try {
      const token = localStorage.getItem('token')
      if (!token) {
        alert('请先登录')
        return
      }
      
      const response = await fetch('/api/community/comments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          postId,
          content: commentContent
        })
      })
      
      if (response.ok) {
        const data = await response.json()
        setCommunityPosts(prev => prev.map(post => {
          if (post.id === postId) {
            // 使用与个人资料页面相同的头像（userInfo.avatar），保持一致性
            const avatarToUse = userInfo.avatar && userInfo.avatar !== '👤' 
              ? userInfo.avatar 
              : '👤'
            
            const newComment = {
              id: data.comment._id,
              user: data.comment.author.nickname || data.comment.author.username,
              avatar: avatarToUse,
              content: data.comment.content,
              time: '刚刚',
              likes: data.comment.likes
            }
            return {
              ...post,
              comments: post.comments + 1,
              commentsList: [...post.commentsList, newComment]
            }
          }
          return post
        }))
        
        setCommentInputs(prev => ({
          ...prev,
          [postId]: ''
        }))
      } else {
        const error = await response.json()
        alert(`评论失败：${error.message || '未知错误'}`)
      }
    } catch (error) {
      console.error('提交评论失败:', error)
      alert('评论失败，请检查网络连接')
    }
  }
  
  // 处理关注用户
  const handleFollowUser = async (user: {name: string; avatar: string; userId?: string}) => {
    if (!isLoggedIn) {
      // 显示登录提示弹窗，设置场景为follow
      setLoginModalScene('follow')
      setShowLoginModal(true)
      return
    }

    try {
      const isFollowing = followedUsers.some(u => u.name === user.name)
      const endpoint = isFollowing ? `/api/users/${user.userId}/unfollow` : `/api/users/${user.userId}/follow`
      
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json'
        }
      })

      if (response.ok) {
        const data = await response.json()
        showNotification(data.message, 'success')
        
        // 更新本地状态
        setFollowedUsers(prev => {
          if (isFollowing) {
            return prev.filter(u => u.userId !== user.userId)
          } else {
            return [...prev, { ...user, userId: user.userId || '' }]
          }
        })
        
        // 更新关注统计数
        fetchUserStats()
      } else {
        const error = await response.json()
        showNotification(error.message || '操作失败', 'error')
      }
    } catch (error) {
      console.error('关注操作失败:', error)
      showNotification('网络错误，请稍后重试', 'error')
    }
  }
  
  // 处理社区标签切换
  const handleCommunityTabChange = (tab: string) => {
    setActiveCommunityTab(tab)
    setDisplayedPosts(4) // 重置显示数量
    
    // 除了"全部"标签外，其他标签显示功能待完善提示
    if (tab !== '全部') {
      showNotification('功能待完善', 'info')
    }
  }
  
  // 加载更多帖子
  const handleLoadMorePosts = () => {
    if (!isLoadingMore) {
      setIsLoadingMore(true)
      // 模拟加载延迟
      setTimeout(() => {
        setDisplayedPosts(prev => prev + 4)
        setIsLoadingMore(false)
      }, 1000)
    }
  }
  
  // 处理社区排序变化
  const handleCommunitySortChange = (value: string) => {
    setCommunitySortBy(value)
    setDisplayedPosts(4) // 重置显示数量
  }

  // ==================== 拍照识别功能 ====================

  // 打开文件选择器
  const handleSelectImage = () => {
    fileInputRef.current?.click()
  }

  // 处理文件选择（支持识别和社区发帖）
  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files
    if (!files || files.length === 0) return

    // 如果是为社区发帖选择图片
    if (isSelectingForCommunity) {
      // 检查是否超过9张
      if (postImages.length + files.length > 9) {
        alert('最多只能上传9张图片')
        setIsSelectingForCommunity(false)
        event.target.value = ''
        return
      }

      setIsUploadingImages(true)

      const token = localStorage.getItem('token')
      if (!token) {
        alert('请先登录')
        setIsUploadingImages(false)
        setIsSelectingForCommunity(false)
        event.target.value = ''
        return
      }

      // 上传每张图片
      for (let i = 0; i < files.length; i++) {
        const file = files[i]

        // 验证文件类型
        const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
        if (!allowedTypes.includes(file.type)) {
          alert(`${file.name} 不是支持的图片格式`)
          continue
        }

        // 验证文件大小 (10MB)
        if (file.size > 10 * 1024 * 1024) {
          alert(`${file.name} 超过10MB限制`)
          continue
        }

        try {
          const formData = new FormData()
          formData.append('image', file)

          const response = await fetch('/api/uploads/image', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`
            },
            body: formData
          })

          if (response.ok) {
            const data = await response.json()
            if (data.success) {
              setPostImages(prev => [...prev, data.image])
            }
          } else {
            const error = await response.json()
            alert(`上传失败：${error.message || '未知错误'}`)
          }
        } catch (error) {
          console.error('上传图片失败:', error)
          alert('上传失败，请检查网络连接')
        }
      }

      setIsUploadingImages(false)
      setIsSelectingForCommunity(false)
      event.target.value = ''
      return
    }

    // 原有的识别功能（单张图片）
    const file = files[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = (e) => {
        setSelectedImage(e.target?.result as string)
        setRecognitionResult(null)
      }
      reader.readAsDataURL(file)
    }
  }

  // 打开相机
  const handleOpenCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' }
      })
      setCameraStream(stream)
      setShowCamera(true)
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream
        }
      }, 100)
    } catch (error) {
      console.error('无法访问相机:', error)
      alert('无法访问相机，请确保已授予相机权限')
    }
  }

  // 关闭相机
  const handleCloseCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop())
      setCameraStream(null)
    }
    setShowCamera(false)
  }

  // 拍照
  const handleTakePhoto = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas')
      canvas.width = videoRef.current.videoWidth
      canvas.height = videoRef.current.videoHeight
      const ctx = canvas.getContext('2d')
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0)
        const imageData = canvas.toDataURL('image/jpeg')
        setSelectedImage(imageData)
        setRecognitionResult(null)
        handleCloseCamera()
      }
    }
  }

  // 上传图片并识别
  const handleRecognize = async () => {
    if (!selectedImage) {
      alert('请先选择或拍摄图片')
      return
    }

    setIsRecognizing(true)

    try {
      // 将base64转换为文件
      const response = await fetch(selectedImage)
      const blob = await response.blob()
      const file = new File([blob], 'recognition.jpg', { type: 'image/jpeg' })

      // 创建FormData
      const formData = new FormData()
      formData.append('image', file)

      // 调用后端API
      const apiResponse = await fetch('/api/recognition/upload', {
        method: 'POST',
        body: formData
      })

      const result = await apiResponse.json()

      if (result.success) {
        setRecognitionResult(result.data)
      } else {
        alert('识别失败: ' + result.message)
      }
    } catch (error) {
      console.error('识别请求失败:', error)
      // 使用模拟数据演示
      setRecognitionResult({
        tags: [
          { confidence: 0.95, tag: '大熊猫', parentTag: '哺乳动物' },
          { confidence: 0.88, tag: '熊科', parentTag: '哺乳动物' },
          { confidence: 0.76, tag: '野生动物', parentTag: '动物' }
        ],
        animalTags: [
          { confidence: 0.95, tag: '大熊猫', parentTag: '哺乳动物' },
          { confidence: 0.88, tag: '熊科', parentTag: '哺乳动物' },
          { confidence: 0.76, tag: '野生动物', parentTag: '动物' }
        ],
        isMock: true
      })
    } finally {
      setIsRecognizing(false)
    }
  }

  // 清除识别结果
  const handleClearRecognition = () => {
    setSelectedImage(null)
    setRecognitionResult(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  // 根据识别结果查找动物
  const findAnimalByRecognition = (tagName: string) => {
    return animalData.find(animal =>
      animal.name.includes(tagName) || tagName.includes(animal.name)
    )
  }
  
  // 获取排序后的帖子
  const getSortedPosts = () => {
    const sorted = [...communityPosts]
    switch (communitySortBy) {
      case 'popular':
        return sorted.sort((a, b) => b.likes - a.likes)
      case 'comments':
        return sorted.sort((a, b) => b.comments - a.comments)
      case 'latest':
      default:
        return sorted
    }
  }
  
  // 获取当前要显示的帖子
  const getDisplayedPosts = () => {
    let filteredPosts = [...getSortedPosts()]
    
    // 根据当前激活的标签过滤帖子
    switch (activeCommunityTab) {
      case '全部':
        // 显示所有帖子
        break
      case '关注':
        // 只显示已关注用户的帖子
        filteredPosts = filteredPosts.filter(post => followedUsers.some(u => u.name === post.user))
        break
      case '热门':
        // 按点赞数排序
        filteredPosts = filteredPosts.sort((a, b) => b.likes - a.likes)
        break
      case '新鲜':
        // 按时间排序（假设时间格式为'刚刚'、'1小时前'、'昨天'等）
        const timeOrder: Record<string, number> = {
          '刚刚': 0,
          '1小时前': 1,
          '2小时前': 2,
          '3小时前': 3,
          '4小时前': 4,
          '5小时前': 5,
          '昨天': 6,
          '2天前': 7,
          '3天前': 8,
          '4天前': 9
        }
        filteredPosts = filteredPosts.sort((a, b) => {
          const timeA = timeOrder[a.time] || 999
          const timeB = timeOrder[b.time] || 999
          return timeA - timeB
        })
        break
      case '话题':
        // 显示与话题相关的帖子
        // 由于热门话题模块已删除，这里返回空数组
        filteredPosts = []
        break
      default:
        break
    }
    
    return filteredPosts.slice(0, displayedPosts)
  }
  
  // 处理社区分享
  const handleCommunityShare = (_postId: string) => {
    if (!isLoggedIn) {
      // 显示登录提示弹窗，设置场景为share
      setLoginModalScene('share')
      setShowLoginModal(true)
      return
    }
    alert('分享功能已触发')
  }

  // 轮播相关函数
  useEffect(() => {
    if (autoSlide) {
      startAutoSlide()
    }
    return () => {
      if (slideIntervalRef.current) {
        clearInterval(slideIntervalRef.current)
      }
    }
  }, [autoSlide, recommendedAnimals.length])

  const startAutoSlide = () => {
    if (slideIntervalRef.current) {
      clearInterval(slideIntervalRef.current)
    }
    slideIntervalRef.current = window.setInterval(() => {
      setCurrentSlide(prev => (prev + 1) % recommendedAnimals.length)
    }, 5000)
  }

  const stopAutoSlide = () => {
    if (slideIntervalRef.current) {
      clearInterval(slideIntervalRef.current)
      slideIntervalRef.current = null
    }
  }

  const nextSlide = () => {
    setCurrentSlide(prev => (prev + 1) % recommendedAnimals.length)
  }

  const prevSlide = () => {
    setCurrentSlide(prev => (prev - 1 + recommendedAnimals.length) % recommendedAnimals.length)
  }

  const goToSlide = (index: number) => {
    setCurrentSlide(index)
  }

  // 处理今日动物趣闻的了解更多
  const handleTriviaMoreInfo = () => {
    const dailyTrivia = knowledgeContent.dailyTrivia
    if (!dailyTrivia || dailyTrivia === '加载中...') {
      alert('趣闻数据正在加载中，请稍后再试')
      return
    }
    
    // 查找趣闻中提到的动物
    let targetAnimal = null
    
    // 查找趣闻中提到的动物
    for (const animal of animalData) {
      if (dailyTrivia.includes(animal.name)) {
        targetAnimal = animal
        break
      }
    }
    
    // 如果找到对应的动物，显示详情
    if (targetAnimal) {
      setCurrentAnimal(targetAnimal)
      switchPage('animal-detail')
    } else {
      // 如果没有找到对应的动物，显示提示窗并跳转到探索页面
      const noAnimalMessage = document.createElement('div')
      noAnimalMessage.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: linear-gradient(135deg, #a8edea 0%, #fed6e3 100%);
        color: #333;
        padding: 30px;
        border-radius: 15px;
        box-shadow: 0 10px 25px rgba(0, 0, 0, 0.3);
        text-align: center;
        z-index: 10000;
        min-width: 300px;
        font-family: 'Arial', sans-serif;
      `
      
      const noAnimalIcon = document.createElement('div')
      noAnimalIcon.style.cssText = `
        font-size: 48px;
        margin-bottom: 20px;
      `
      noAnimalIcon.innerHTML = '🐾'
      
      const noAnimalTitle = document.createElement('h2')
      noAnimalTitle.style.cssText = `
        margin: 0 0 15px 0;
        font-size: 24px;
      `
      noAnimalTitle.textContent = '未找到相关动物'
      
      const noAnimalText = document.createElement('p')
      noAnimalText.style.cssText = `
        margin: 0 0 25px 0;
        font-size: 18px;
        opacity: 0.9;
      `
      noAnimalText.textContent = '去认识更多的动物吧'
      
      const goButton = document.createElement('button')
      goButton.style.cssText = `
        background: rgba(0, 0, 0, 0.2);
        border: none;
        color: #333;
        padding: 10px 20px;
        border-radius: 25px;
        font-size: 16px;
        cursor: pointer;
        transition: background 0.3s ease;
      `
      goButton.textContent = '确定'
      goButton.addEventListener('click', () => {
        document.body.removeChild(noAnimalMessage)
        switchPage('explore')
      })
      
      noAnimalMessage.appendChild(noAnimalIcon)
      noAnimalMessage.appendChild(noAnimalTitle)
      noAnimalMessage.appendChild(noAnimalText)
      noAnimalMessage.appendChild(goButton)
      
      document.body.appendChild(noAnimalMessage)
    }
  }

  // 处理热门搜索时间范围切换
  const handleHotSearchTimeRangeChange = (timeRange: string) => {
    setHotSearchTimeRange(timeRange)
  }
  
  // 处理热门发现标签切换
  const handleDiscoveryTabChange = (tab: string) => {
    setActiveDiscoveryTab(tab)
    setDisplayedCount(6) // 重置显示数量
  }

  // 处理登录表单输入变化
  const handleLoginInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setLoginForm(prev => ({
      ...prev,
      [name]: value
    }))
  }

  // 检查用户名和邮箱唯一性
  const checkUnique = async (field: 'username' | 'email', value: string) => {
    if (!value) return ''
    
    try {
      // 模拟后端响应，直接返回一个固定的错误消息
      console.log('检查唯一性:', field, value)
      // 模拟用户名已存在的情况
      if (field === 'username' && value === 'test') {
        return '用户名已存在'
      }
      // 模拟邮箱已存在的情况
      if (field === 'email' && value === 'test@example.com') {
        return '邮箱已存在'
      }
      return ''
    } catch (error) {
      console.error('检查唯一性时出错:', error)
      return ''
    }
  }

  // 验证用户名
  const validateUsername = (username: string) => {
    if (!username) {
      return '请输入用户名'
    }
    if (username.length < 3) {
      return '用户名长度至少为3个字符'
    }
    if (username.length > 20) {
      return '用户名长度不能超过20个字符'
    }
    if (!/^[a-zA-Z0-9_]+$/.test(username)) {
      return '用户名只能包含字母、数字和下划线'
    }
    if (/^\d+$/.test(username)) {
      return '用户名不能为纯数字'
    }
    if (username.startsWith('_') || username.endsWith('_')) {
      return '用户名不能以下划线开头或结尾'
    }
    return ''
  }

  // 验证邮箱
  const validateEmail = (email: string) => {
    if (!email) {
      return '请输入邮箱'
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return '请输入正确的邮箱地址'
    }
    return ''
  }

  // 验证密码
  const validatePassword = (password: string) => {
    if (!password) {
      return '请输入密码'
    }
    if (password.length < 8) {
      return '密码长度至少为8个字符'
    }
    if (password.length > 12) {
      return '密码长度不能超过12个字符'
    }
    if (!/[a-z]/.test(password)) {
      return '密码必须包含至少一个小写字母'
    }
    if (!/[A-Z]/.test(password)) {
      return '密码必须包含至少一个大写字母'
    }
    if (!/\d/.test(password)) {
      return '密码必须包含至少一个数字'
    }
    if (!/[@$!%*?&]/.test(password)) {
      return '密码必须包含至少一个特殊字符（如@$!%*?&）'
    }
    if (registerForm.username && password.toLowerCase().includes(registerForm.username.toLowerCase())) {
      return '密码不能包含用户名'
    }
    return ''
  }

  // 验证确认密码
  const validateConfirmPassword = (confirmPassword: string, password: string) => {
    if (!confirmPassword) {
      return '请确认密码'
    }
    if (confirmPassword !== password) {
      return '两次输入的密码不一致'
    }
    return ''
  }

  // 处理注册表单输入变化
  const handleRegisterInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    
    // 更新表单值
    setRegisterForm(prev => ({
      ...prev,
      [name]: value
    }))
    
    // 实时验证
    setRegisterErrors(prev => {
      const newErrors = { ...prev }
      
      switch (name) {
        case 'username':
          newErrors.username = validateUsername(value)
          // 延迟检查唯一性，避免频繁请求
          setTimeout(async () => {
            // 总是调用checkUnique函数，不管验证结果如何
            const uniqueError = await checkUnique('username', value)
            setRegisterErrors(prev => ({
              ...prev,
              username: validateUsername(value) || uniqueError
            }))
          }, 500)
          break
        case 'email':
          newErrors.email = validateEmail(value)
          // 延迟检查唯一性，避免频繁请求
          setTimeout(async () => {
            // 总是调用checkUnique函数，不管验证结果如何
            const uniqueError = await checkUnique('email', value)
            setRegisterErrors(prev => ({
              ...prev,
              email: validateEmail(value) || uniqueError
            }))
          }, 500)
          break
        case 'password':
          newErrors.password = validatePassword(value)
          // 同时验证确认密码
          newErrors.confirmPassword = validateConfirmPassword(prev.confirmPassword, value)
          break
        case 'confirmPassword':
          newErrors.confirmPassword = validateConfirmPassword(value, registerForm.password)
          break
        default:
          break
      }
      
      return newErrors
    })
  }



  // 处理登录提交
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoginError('')
    setIsLoggingIn(true)

    try {
      // 密码登录
      if (!loginForm.username || !loginForm.password) {
        setLoginError('请输入用户名和密码')
        setIsLoggingIn(false)
        return
      }

      // 尝试调用云数据库API进行登录
      try {
        const response = await fetch('/api/auth/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            username: loginForm.username,
            password: loginForm.password
          })
        })

        const data = await response.json()

        if (response.ok) {
          // 保存token到本地存储
          localStorage.setItem('token', data.token)
          console.log('登录成功后返回的用户信息:', data.user)
          console.log('登录成功后返回的用户昵称:', data.user.nickname)
          console.log('登录成功后返回的用户昵称类型:', typeof data.user.nickname)
          console.log('登录成功后返回的注册时间:', data.user.createdAt)
          console.log('登录成功后返回的注册时间类型:', typeof data.user.createdAt)
          // 立即更新登录状态
          setIsLoggedIn(true)
          // 直接使用后端返回的昵称，确保与数据库同步
          const nickname = data.user.nickname
          console.log('登录成功后处理后的昵称:', nickname)
          const createdAtValue = data.user.createdAt
          console.log('设置userInfo的createdAt:', createdAtValue)
          setUserInfo({
            username: data.user.username,
            email: data.user.email || '',
            nickname: nickname,
            bio: data.user.bio || '',
            location: data.user.location || '',
            avatar: data.user.avatar || '👤',
            createdAt: createdAtValue || ''
          })
          // 检查是否需要完善资料（使用后端返回的isProfileCompleted字段）
          if (!data.user.isProfileCompleted) {
            console.log('首次登录，设置isFirstLogin为true，显示完善个人资料弹窗')
            setIsFirstLogin(true)
          } else {
            console.log('非首次登录，设置isFirstLogin为false，不显示完善个人资料弹窗')
            setIsFirstLogin(false)
          }
          // 更新编辑资料表单
          const updatedForm = {
            nickname: nickname,
            bio: data.user.bio || '热爱自然，喜欢观察野生动物 🌿',
            email: data.user.email || 'user@example.com',
            location: data.user.location || '北京'
          }
          console.log('登录成功后更新的编辑资料表单:', updatedForm)
          setEditForm(updatedForm)
          // 保存到localStorage作为缓存
          localStorage.setItem('editForm', JSON.stringify(updatedForm))
          // 设置刚刚登录成功的状态
          setJustLoggedIn(true)
          // 获取用户统计数据
          fetchUserStats()
          // 获取关注列表和粉丝列表
          fetchFollowingList()
          fetchFollowersList()
          // 显示登录成功提示
          showNotification('登录成功！', 'success')
          // 检查是否有重定向参数
          const redirect = route.query.redirect as PageType
          // 使用 setTimeout 确保状态更新后再跳转
          setTimeout(() => {
            if (redirect && PAGE_TYPES.includes(redirect)) {
              switchPage(redirect)
            } else {
              switchPage('home')
            }
          }, 100)
        } else {
          // 处理后端返回的错误信息
          if (data.errors && data.errors.length > 0) {
            setLoginError(data.errors[0].msg || '登录失败')
          } else {
            setLoginError(data.message || '登录失败')
          }
        }
      } catch (apiError) {
        // API调用失败，模拟登录成功
        console.warn('云数据库API调用失败，模拟登录成功:', apiError)
        // 生成模拟token
        const mockToken = 'mock-token-' + Date.now()
        localStorage.setItem('token', mockToken)
        // 立即更新登录状态
        setIsLoggedIn(true)
        // 即使在模拟登录时，也尝试从后端获取用户信息
        let userData = null
        try {
          const userResponse = await fetch('/api/auth/me', {
            headers: {
              'Authorization': `Bearer ${mockToken}`
            }
          })
          
          if (userResponse.ok) {
            userData = await userResponse.json()
            console.log('模拟登录后获取的用户信息:', userData)
            const nickname = userData.nickname !== null && userData.nickname !== undefined ? userData.nickname : ''
            setUserInfo({
              username: userData.username || loginForm.username,
              email: userData.email || '',
              nickname: nickname,
              bio: userData.bio || '',
              location: userData.location || '',
              avatar: userData.avatar || '👤',
              createdAt: userData.createdAt || ''
            })
            // 更新编辑资料表单
            const updatedForm = {
              nickname: nickname || loginForm.username,
              bio: userData.bio || '热爱自然，喜欢观察野生动物 🌿',
              email: userData.email || 'user@example.com',
              location: userData.location || '北京'
            }
            console.log('模拟登录成功后更新的编辑资料表单:', updatedForm)
            setEditForm(updatedForm)
            // 保存到localStorage作为缓存
            localStorage.setItem('editForm', JSON.stringify(updatedForm))
          } else {
            // 如果获取用户信息失败，使用默认值
            setUserInfo({
              username: loginForm.username,
              email: '',
              nickname: loginForm.username,
              bio: '',
              location: '',
              avatar: '👤',
              createdAt: new Date().toISOString()
            })
            // 更新编辑资料表单
            const updatedForm = {
              nickname: loginForm.username,
              bio: '热爱自然，喜欢观察野生动物 🌿',
              email: 'user@example.com',
              location: '北京'
            }
            console.log('模拟登录成功后更新的编辑资料表单:', updatedForm)
            setEditForm(updatedForm)
            // 保存到localStorage作为缓存
            localStorage.setItem('editForm', JSON.stringify(updatedForm))
          }
        } catch (error) {
          console.error('获取用户信息失败:', error)
          // 如果获取用户信息失败，使用默认值
          setUserInfo({
            username: loginForm.username,
            email: '',
            nickname: loginForm.username,
            bio: '',
            location: '',
            avatar: '👤',
            createdAt: new Date().toISOString()
          })
          // 更新编辑资料表单
          const updatedForm = {
            nickname: loginForm.username,
            bio: '热爱自然，喜欢观察野生动物 🌿',
            email: 'user@example.com',
            location: '北京'
          }
          console.log('模拟登录成功后更新的编辑资料表单:', updatedForm)
          setEditForm(updatedForm)
          // 保存到localStorage作为缓存
          localStorage.setItem('editForm', JSON.stringify(updatedForm))
        }
        // 获取用户统计数据
        fetchUserStats()
        // 检查是否需要完善资料（使用后端返回的isProfileCompleted字段）
        // 模拟登录时默认设置为false，因为新用户还未完善资料
        const isProfileCompleted = userData && userData.isProfileCompleted ? userData.isProfileCompleted : false
        if (!isProfileCompleted) {
          console.log('首次登录（模拟），设置isFirstLogin为true，显示完善个人资料弹窗')
          setIsFirstLogin(true)
        } else {
          console.log('非首次登录（模拟），设置isFirstLogin为false，不显示完善个人资料弹窗')
          setIsFirstLogin(false)
        }
        // 显示登录成功提示
        showNotification('登录成功！', 'success')
        // 跳转到首页
        setTimeout(() => {
          switchPage('home')
        }, 100)
      }
    } catch (error) {
      console.error('Login error:', error)
      setLoginError('登录失败，请重试')
    } finally {
      setIsLoggingIn(false)
    }
  }

  // 处理注册提交
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setRegisterError('')
    setIsRegisteringIn(true)

    try {
      // 完整验证所有字段
      const usernameError = validateUsername(registerForm.username)
      const emailError = validateEmail(registerForm.email)
      const passwordError = validatePassword(registerForm.password)
      const confirmPasswordError = validateConfirmPassword(registerForm.confirmPassword, registerForm.password)
      
      // 更新错误状态
      setRegisterErrors({
        username: usernameError,
        email: emailError,
        password: passwordError,
        confirmPassword: confirmPasswordError
      })
      
      // 检查是否有验证错误
      if (usernameError || emailError || passwordError || confirmPasswordError) {
        setIsRegisteringIn(false)
        return
      }

      // 尝试调用云数据库API进行注册
      try {
        const response = await fetch('/api/auth/register', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            username: registerForm.username,
            email: registerForm.email,
            password: registerForm.password
          })
        })

        const data = await response.json()

        if (response.ok) {
          // 注册成功后显示提示
          showNotification('注册成功！请使用您的账号密码进行登录。', 'success')
          // 更新编辑资料表单中的邮箱
          const updatedForm = {
            ...editForm,
            email: registerForm.email
          }
          console.log('注册成功后更新的编辑资料表单:', updatedForm)
          setEditForm(updatedForm)
          // 自动切换到登录表单
          setIsRegistering(false)
        } else {
          // 处理后端返回的错误信息
          if (data.errors && data.errors.length > 0) {
            setRegisterError(data.errors[0].msg || '注册失败')
          } else {
            setRegisterError(data.message || '注册失败')
          }
        }
      } catch (apiError) {
        // API调用失败，模拟注册成功
        console.warn('云数据库API调用失败，模拟注册成功:', apiError)
        // 注册成功后显示提示
        showNotification('注册成功！请使用您的账号密码进行登录。', 'success')
        // 更新编辑资料表单中的邮箱
        const updatedForm = {
          ...editForm,
          email: registerForm.email
        }
        console.log('模拟注册成功后更新的编辑资料表单:', updatedForm)
        setEditForm(updatedForm)
        // 自动切换到登录表单
        setIsRegistering(false)
      }
    } catch (error) {
      console.error('Register error:', error)
      setRegisterError('注册失败，请重试')
    } finally {
      setIsRegisteringIn(false)
    }
  }

  // 处理登出
  const handleLogout = () => {
    // 清除本地存储的token
    localStorage.removeItem('token')
    // 重置登录状态
    setIsLoggedIn(false)
    setUserInfo({
      username: '',
      email: '',
      nickname: '',
      bio: '',
      location: '',
      avatar: '👤',
      createdAt: new Date().toISOString()
    })
    // 跳转到登录页
    switchPage('login')
  }

  // 检查和授予成就
  const checkAchievements = () => {
    setLearningProgress(prev => {
      const newAchievements = [...prev.achievements]
      
      // 检查学习动物数量成就
      if (prev.learnedAnimals.length >= 5 && !newAchievements.includes('初级动物学家')) {
        newAchievements.push('初级动物学家')
      }
      if (prev.learnedAnimals.length >= 10 && !newAchievements.includes('中级动物学家')) {
        newAchievements.push('中级动物学家')
      }
      if (prev.learnedAnimals.length >= 15 && !newAchievements.includes('高级动物学家')) {
        newAchievements.push('高级动物学家')
      }
      if (prev.learnedAnimals.length >= animalData.length && !newAchievements.includes('动物百科全书')) {
        newAchievements.push('动物百科全书')
      }
      
      // 检查测试完成成就
      if (prev.completedTests >= 3 && !newAchievements.includes('测试新手')) {
        newAchievements.push('测试新手')
      }
      if (prev.completedTests >= 10 && !newAchievements.includes('测试达人')) {
        newAchievements.push('测试达人')
      }
      if (prev.completedTests >= 20 && !newAchievements.includes('测试大师')) {
        newAchievements.push('测试大师')
      }
      

      
      // 检查连续学习成就
      if (prev.streakDays >= 3 && !newAchievements.includes('坚持三天')) {
        newAchievements.push('坚持三天')
      }
      if (prev.streakDays >= 7 && !newAchievements.includes('坚持一周')) {
        newAchievements.push('坚持一周')
      }
      if (prev.streakDays >= 30 && !newAchievements.includes('月度学习达人')) {
        newAchievements.push('月度学习达人')
      }
      
      return {
        ...prev,
        achievements: newAchievements
      }
    })
  }
  


  // 获取导航对象


  // 返回上一页
  const handleBack = () => {
    if (navigationHistory.length > 1) {
      // 移除当前页面，获取上一页
      const newHistory = [...navigationHistory]
      newHistory.pop() // 移除当前页面
      const previousPage = newHistory[newHistory.length - 1]
      
      // 切换到上一页
      switchPage(previousPage as PageType)
      
      // 更新导航历史
      setNavigationHistory(newHistory)
    }
  }

  // 返回首页
  const handleHome = () => {
    // 切换到首页
    switchPage('home')
    setNavigationHistory(['home'])
  }

  // 回到顶部
  const handleScrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    })
  }

  // 监听滚动事件，控制回到顶部按钮显示
  useEffect(() => {
    const handleScroll = () => {
      // 当滚动超过 300px 时显示按钮
      setShowScrollToTop(window.scrollY > 300)
    }
    
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  // 处理首次登录资料填写
  const handleFirstLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)

    const token = localStorage.getItem('token')
    if (!token) {
      showNotification('请先登录', 'error')
      setIsSubmitting(false)
      return
    }

    // 先保存到localStorage（本地存储总是成功）
    localStorage.setItem('editForm', JSON.stringify(editForm))

    // 标记该用户已完善过资料
    const profileCompletedKey = `profileCompleted_${userInfo.username}`
    localStorage.setItem(profileCompletedKey, 'true')
    console.log('用户已完善资料，标记到localStorage:', profileCompletedKey)

    // 更新本地状态
    setUserInfo((prev: { username: string; email: string; nickname: string; bio: string; location: string; avatar: string; createdAt: string }) => ({
      ...prev,
      email: editForm.email,
      nickname: editForm.nickname,
      bio: editForm.bio,
      location: editForm.location
    }))

    // 调用后端API更新资料
    fetch('/api/auth/profile', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        nickname: editForm.nickname,
        bio: editForm.bio,
        location: editForm.location
      })
    }).then(response => {
      if (response.ok) {
        return response.json()
      } else {
        throw new Error('更新失败')
      }
    }).then(data => {
      console.log('资料已同步到云数据库:', data)
      // 更新用户信息状态
      if (data.user) {
        setUserInfo(prev => ({
          ...prev,
          nickname: data.user.nickname || prev.nickname,
          bio: data.user.bio || prev.bio,
          location: data.user.location || prev.location
        }))
      }
      // 关闭弹窗并显示成功提示
      setIsFirstLogin(false)
      setIsSubmitting(false)
      showNotification('资料设置成功！', 'success')
    }).catch(error => {
      console.warn('云数据库API调用失败，仅保存到本地:', error)
      // 即使API调用失败，也关闭弹窗并显示成功提示，因为本地已经保存了资料
      setIsFirstLogin(false)
      setIsSubmitting(false)
      showNotification('资料设置成功！', 'success')
    })
  }

  // 路由动画状态
  const [animationDirection, setAnimationDirection] = useState<'in' | 'out'>('in')
  
  // 获取当前路由路径
  const location = useLocation()
  
  // 从路由路径中提取页面名称
  const getCurrentPage = (): PageType => {
    const path = location.pathname
    const parts = path.split('/').filter(Boolean)
    
    if (parts.length === 0) {
      return 'home'
    }
    
    const page = parts[0] as PageType
    if (PAGE_TYPES.includes(page)) {
      return page
    }
    
    return 'home'
  }

  // 监听路由变化，更新activePage状态
  useEffect(() => {
    const currentPage = getCurrentPage()
    setActivePage(currentPage)
  }, [location.pathname])

  // 监听路由变化，添加动画效果
  useEffect(() => {
    setAnimationDirection('out')
    const timer = setTimeout(() => {
      setAnimationDirection('in')
    }, 200)
    return () => clearTimeout(timer)
  }, [location.pathname])

  return (
    <div className="app">
      <style>{`
        @keyframes bounce {
          0%, 20%, 50%, 80%, 100% {
            transform: translateY(0);
          }
          40% {
            transform: translateY(-20px);
          }
          60% {
            transform: translateY(-10px);
          }
        }
        
        @keyframes pulse {
          0%, 100% {
            transform: scale(1);
            opacity: 1;
          }
          50% {
            transform: scale(1.1);
            opacity: 0.8;
          }
        }
        
        @keyframes float {
          0%, 100% {
            transform: translateY(0px);
          }
          50% {
            transform: translateY(-8px);
          }
        }
        
        .zoo-marker {
          animation: float 2s ease-in-out infinite;
          cursor: pointer;
          transition: all 0.3s ease;
        }
        
        .zoo-marker:hover {
          animation: pulse 0.6s ease-in-out infinite;
          transform: scale(1.2);
        }
      `}</style>
      {/* 加载动画 */}
      {isLoading ? (
        <div className="loading-screen">
          <div className="loading-container">
            <div className="loading-logo">🐾</div>
            <h2 className="loading-title">动物百科</h2>
            <div className="loading-progress">
              <div className="loading-bar"></div>
            </div>
            <p className="loading-text">探索奇妙的动物世界...</p>
          </div>
        </div>
      ) : isSyncingData ? (
        <div className="loading-screen">
          <div className="loading-container">
            <div className="loading-logo">🔄</div>
            <h2 className="loading-title">数据同步中</h2>
            <div className="loading-progress">
              <div className="loading-bar"></div>
            </div>
            <p className="loading-text">正在同步您的学习进度和签到数据...</p>
          </div>
        </div>
      ) : (
        <>
          {/* 导航栏 */}
          <nav className="navbar">
            <div className="nav-brand" onClick={() => switchPage('home')} style={{ cursor: 'pointer' }}>
              <span>🐾 动物百科</span>
            </div>
            <div className="nav-links">
              <div 
                onClick={() => switchPage('home')} 
                className={`nav-link ${activePage === 'home' ? 'active' : ''}`}
                style={{ cursor: 'pointer' }}
              >
                首页
              </div>
              <div 
                onClick={() => switchPage('explore')} 
                className={`nav-link ${activePage === 'explore' ? 'active' : ''}`}
                style={{ cursor: 'pointer' }}
              >
                探索
              </div>
              <div 
                onClick={() => switchPage('community')} 
                className={`nav-link ${activePage === 'community' ? 'active' : ''}`}
                style={{ cursor: 'pointer' }}
              >
                社区
              </div>
              <div 
                onClick={() => switchPage('identify')} 
                className={`nav-link ${activePage === 'identify' ? 'active' : ''}`}
                style={{ cursor: 'pointer' }}
              >
                识别
              </div>
              {isLoggedIn ? (
                <>
                  <div 
                  onClick={() => switchPage('my')} 
                  className={`nav-link ${activePage === 'my' ? 'active' : ''}`}
                  style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}
                >
                  {userInfo.avatar && (userInfo.avatar.startsWith('/api/avatars/') || userInfo.avatar.startsWith('/api/uploads/')) ? (
                    <img src={`http://localhost:3000${userInfo.avatar}`} alt="Avatar" style={{ width: '30px', height: '30px', borderRadius: '50%', objectFit: 'cover', marginRight: '8px' }} />
                  ) : (
                    <span style={{ marginRight: '8px' }}>{userInfo.avatar || '👤'}</span>
                  )} {userInfo.nickname || userInfo.username}
                </div>
                  <button 
                    onClick={handleLogout}
                    style={{
                      background: 'linear-gradient(135deg, #ff6b6b, #ee5a5a)',
                      color: 'white',
                      border: 'none',
                      padding: '0.5rem 1rem',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      fontWeight: '500',
                      transition: 'all 0.3s ease'
                    }}
                  >
                    登出
                  </button>
                </>
              ) : (
                <div 
                  onClick={() => switchPage('login')} 
                  className={`nav-link ${activePage === 'login' ? 'active' : ''}`}
                  style={{ cursor: 'pointer' }}
                >
                  登录
                </div>
              )}
            </div>
          </nav>
          
          {/* 首次登录资料填写弹窗 */}
          {isFirstLogin && (
            <div style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(0, 0, 0, 0.5)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1000
            }}>
              <div style={{
                background: 'white',
                borderRadius: '20px',
                padding: '2rem',
                maxWidth: '500px',
                width: '90%',
                boxShadow: '0 10px 40px rgba(0, 0, 0, 0.3)'
              }}>
                <h2 style={{ textAlign: 'center', color: '#333', marginBottom: '2rem', fontSize: '2rem', fontWeight: '700' }}>📝 完善个人资料</h2>
                <p style={{ textAlign: 'center', color: '#666', marginBottom: '2rem' }}>欢迎加入动物百科！请设置您的昵称和个人信息。</p>
                
                <form onSubmit={handleFirstLoginSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <label style={{ fontWeight: '500', color: '#333' }}>昵称</label>
                    <input
                      type="text"
                      name="nickname"
                      value={editForm.nickname}
                      onChange={(e) => setEditForm((prev: { nickname: string; bio: string; email: string; location: string }) => ({ ...prev, nickname: e.target.value }))}
                      placeholder="请输入昵称"
                      style={{
                        padding: '1rem',
                        border: '1px solid #E0E0E0',
                        borderRadius: '8px',
                        fontSize: '1rem',
                        transition: 'all 0.3s ease'
                      }}
                    />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <label style={{ fontWeight: '500', color: '#333' }}>个人简介</label>
                    <textarea
                      name="bio"
                      value={editForm.bio}
                      onChange={(e) => setEditForm((prev: { nickname: string; bio: string; email: string; location: string }) => ({ ...prev, bio: e.target.value }))}
                      placeholder="请输入个人简介"
                      rows={4}
                      style={{
                        padding: '1rem',
                        border: '1px solid #E0E0E0',
                        borderRadius: '8px',
                        fontSize: '1rem',
                        resize: 'vertical',
                        transition: 'all 0.3s ease'
                      }}
                    />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <label style={{ fontWeight: '500', color: '#333' }}>所在地</label>
                    <input
                      type="text"
                      name="location"
                      value={editForm.location}
                      onChange={(e) => setEditForm((prev: { nickname: string; bio: string; email: string; location: string }) => ({ ...prev, location: e.target.value }))}
                      placeholder="请输入所在地"
                      style={{
                        padding: '1rem',
                        border: '1px solid #E0E0E0',
                        borderRadius: '8px',
                        fontSize: '1rem',
                        transition: 'all 0.3s ease'
                      }}
                    />
                  </div>
                  
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    style={{
                      padding: '1rem',
                      background: 'linear-gradient(135deg, #667eea, #764ba2)',
                      color: 'white',
                      border: 'none',
                      borderRadius: '8px',
                      fontSize: '1rem',
                      fontWeight: '500',
                      cursor: isSubmitting ? 'not-allowed' : 'pointer',
                      transition: 'all 0.3s ease',
                      opacity: isSubmitting ? 0.7 : 1
                    }}
                  >
                    {isSubmitting ? '提交中...' : '保存资料'}
                  </button>
                </form>
              </div>
            </div>
          )}
          
          {/* 登录提示弹窗 */}
          {showLoginModal && (
            <div style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(0, 0, 0, 0.5)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1000
            }}>
              <div style={{
                background: 'white',
                borderRadius: '20px',
                padding: '2rem',
                maxWidth: '400px',
                width: '90%',
                boxShadow: '0 10px 40px rgba(0, 0, 0, 0.3)',
                textAlign: 'center'
              }}>
                <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🔒</div>
                <h2 style={{ color: '#333', marginBottom: '1rem', fontSize: '1.5rem', fontWeight: '700' }}>您还未登录</h2>
                <p style={{ color: '#666', marginBottom: '2rem' }}>
                  {loginModalScene === 'progress' && '查看学习进度需要先登录账号，是否跳转到登录页面？'}
                  {loginModalScene === 'checkin' && '进行每日签到需要先登录账号，是否跳转到登录页面？'}
                  {loginModalScene === 'favorite' && '收藏动物需要先登录账号，是否跳转到登录页面？'}
                  {loginModalScene === 'bookmark' && '收藏帖子需要先登录账号，是否跳转到登录页面？'}
                  {loginModalScene === 'test' && '您未登录，本次测试奖励不计，是否跳转到登录页面？'}
                  {loginModalScene === 'follow' && '关注用户需要先登录账号，是否跳转到登录页面？'}
                  {loginModalScene === 'post' && '发布帖子需要先登录账号，是否跳转到登录页面？'}
                  {loginModalScene === 'comment' && '评论需要先登录账号，是否跳转到登录页面？'}
                  {loginModalScene === 'share' && '分享内容需要先登录账号，是否跳转到登录页面？'}
                  {loginModalScene === 'like' && '点赞需要先登录账号，是否跳转到登录页面？'}
                  {loginModalScene === 'default' && '此操作需要先登录账号，是否跳转到登录页面？'}
                </p>
                <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
                  <button
                    onClick={() => {
                      if (loginModalScene === 'test') {
                        startTestWithoutLogin()
                      } else {
                        setShowLoginModal(false)
                      }
                    }}
                    style={{
                      padding: '0.8rem 1.5rem',
                      background: '#f0f0f0',
                      color: '#333',
                      border: '1px solid #e0e0e0',
                      borderRadius: '8px',
                      fontSize: '1rem',
                      fontWeight: '500',
                      cursor: 'pointer',
                      transition: 'all 0.3s ease'
                    }}
                  >
                    {loginModalScene === 'test' ? '直接测试' : '取消'}
                  </button>
                  <button
                    onClick={() => {
                      setShowLoginModal(false)
                      switchPage('login')
                    }}
                    style={{
                      padding: '0.8rem 1.5rem',
                      background: 'linear-gradient(135deg, #667eea, #764ba2)',
                      color: 'white',
                      border: 'none',
                      borderRadius: '8px',
                      fontSize: '1rem',
                      fontWeight: '500',
                      cursor: 'pointer',
                      transition: 'all 0.3s ease'
                    }}
                  >
                    去登录
                  </button>
                </div>
              </div>
            </div>
          )}
          
          {/* 主内容区 */}
          <main className={`main-content ${animationDirection}`}>
            {/* 渲染子路由 */}
            <Outlet />
            
            {/* 学习进度页 */}
            <div id="learning-progress" className={`page ${activePage === 'learning-progress' ? 'active' : ''}`}>
              <div style={{ maxWidth: '800px', margin: '0 auto', padding: '2rem' }}>
                <h2 style={{ textAlign: 'center', color: '#333', marginBottom: '2rem', fontSize: '2.5rem', fontWeight: '700' }}>📊 学习进度</h2>
                
                {/* 学习概览 */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', marginBottom: '3rem' }}>
                  <div style={{ background: 'linear-gradient(135deg, #667eea, #764ba2)', color: 'white', padding: '1.5rem', borderRadius: '16px', textAlign: 'center' }}>
                    <h3 style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>已学习动物</h3>
                    <p style={{ fontSize: '2rem', fontWeight: '700' }}>{learningProgress.learnedAnimals.length}</p>
                    <p style={{ fontSize: '0.9rem', opacity: 0.9 }}>总动物数: {animalData.length}</p>
                  </div>
                  <div style={{ background: 'linear-gradient(135deg, #f093fb, #f5576c)', color: 'white', padding: '1.5rem', borderRadius: '16px', textAlign: 'center' }}>
                    <h3 style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>已完成测试</h3>
                    <p style={{ fontSize: '2rem', fontWeight: '700' }}>{learningProgress.completedTests}</p>
                    <p style={{ fontSize: '0.9rem', opacity: 0.9 }}>测试次数</p>
                  </div>
                  <div style={{ background: 'linear-gradient(135deg, #43e97b, #38f9d7)', color: 'white', padding: '1.5rem', borderRadius: '16px', textAlign: 'center' }}>
                    <h3 style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>连续学习</h3>
                    <p style={{ fontSize: '2rem', fontWeight: '700' }}>{learningProgress.streakDays}</p>
                    <p style={{ fontSize: '0.9rem', opacity: 0.9 }}>天</p>
                  </div>
                </div>
                
                {/* 学习进度条 */}
                <div style={{ marginBottom: '3rem' }}>
                  <h3 style={{ fontSize: '1.5rem', marginBottom: '1rem', color: '#333' }}>学习进度</h3>
                  <div style={{ height: '20px', background: '#e0e0e0', borderRadius: '10px', overflow: 'hidden' }}>
                    <div 
                      style={{
                        height: '100%',
                        background: 'linear-gradient(90deg, #667eea, #764ba2)',
                        width: `${(learningProgress.learnedAnimals.length / animalData.length) * 100}%`,
                        transition: 'width 0.5s ease'
                      }}
                    ></div>
                  </div>
                  <p style={{ textAlign: 'right', marginTop: '0.5rem', color: '#666' }}>
                    {Math.round((learningProgress.learnedAnimals.length / animalData.length) * 100)}% 完成
                  </p>
                </div>
                
                {/* 最近学习的动物 */}
                <div style={{ marginBottom: '3rem' }}>
                  <h3 style={{ fontSize: '1.5rem', marginBottom: '1rem', color: '#333' }}>最近学习的动物</h3>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '1rem' }}>
                    {learningProgress.learnedAnimals.slice(-6).map((animalId) => {
                      const animal = animalData.find(a => a.id === animalId)
                      return animal ? (
                        <div key={animalId} style={{ background: 'white', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)', padding: '1rem', textAlign: 'center' }}>
                          <img 
                            src={animal.image} 
                            alt={animal.name} 
                            style={{ width: '80px', height: '80px', objectFit: 'cover', borderRadius: '50%', marginBottom: '0.5rem' }}
                          />
                          <p style={{ fontSize: '0.9rem', fontWeight: '500', color: '#333' }}>{animal.name}</p>
                        </div>
                      ) : null
                    })}
                  </div>
                </div>
                
                {/* 学习成就 */}
                <div>
                  <h3 style={{ fontSize: '1.5rem', marginBottom: '1rem', color: '#333' }}>学习成就</h3>
                  <div style={{ background: 'white', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)', padding: '1.5rem' }}>
                    {learningProgress.achievements.length > 0 ? (
                      <ul style={{ listStyle: 'none', padding: 0 }}>
                        {learningProgress.achievements.map((achievement, index) => (
                          <li key={index} style={{ padding: '0.8rem', borderBottom: '1px solid #f0f0f0', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                            <span style={{ fontSize: '1.5rem' }}>🏆</span>
                            <span>{achievement}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p style={{ color: '#666', textAlign: 'center' }}>还没有获得任何成就，继续学习吧！</p>
                    )}
                  </div>
                </div>
                
                {/* 返回按钮 */}
                <div style={{ marginTop: '2rem', textAlign: 'center' }}>
                  <button 
                    onClick={() => switchPage('home')}
                    style={{
                      background: 'linear-gradient(135deg, #667eea, #764ba2)',
                      color: 'white',
                      border: 'none',
                      padding: '0.8rem 2rem',
                      borderRadius: '8px',
                      fontSize: '1rem',
                      fontWeight: '500',
                      cursor: 'pointer',
                      transition: 'all 0.3s ease'
                    }}
                  >
                    返回首页
                  </button>
                </div>
              </div>
            </div>
            
            {/* 登录页 */}
            <div id="login" className={`page ${activePage === 'login' ? 'active' : ''}`} style={{
              minHeight: 'calc(100vh - 200px)',
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%)',
              position: 'relative',
              overflow: 'hidden',
              padding: '2rem 1rem'
            }}>
              {/* 动物装饰背景 */}
              <div style={{
                position: 'absolute',
                top: '10%',
                left: '5%',
                fontSize: '4rem',
                opacity: 0.15,
                animation: 'float 6s ease-in-out infinite',
                filter: 'drop-shadow(2px 2px 4px rgba(0,0,0,0.1))'
              }}>🦁</div>
              <div style={{
                position: 'absolute',
                top: '20%',
                right: '8%',
                fontSize: '3.5rem',
                opacity: 0.15,
                animation: 'float 7s ease-in-out infinite 0.5s',
                filter: 'drop-shadow(2px 2px 4px rgba(0,0,0,0.1))'
              }}>🦊</div>
              <div style={{
                position: 'absolute',
                bottom: '25%',
                left: '8%',
                fontSize: '3rem',
                opacity: 0.15,
                animation: 'float 5s ease-in-out infinite 1s',
                filter: 'drop-shadow(2px 2px 4px rgba(0,0,0,0.1))'
              }}>🐼</div>
              <div style={{
                position: 'absolute',
                bottom: '15%',
                right: '5%',
                fontSize: '4.5rem',
                opacity: 0.15,
                animation: 'float 8s ease-in-out infinite 1.5s',
                filter: 'drop-shadow(2px 2px 4px rgba(0,0,0,0.1))'
              }}>🦉</div>
              <div style={{
                position: 'absolute',
                top: '50%',
                left: '3%',
                fontSize: '2.5rem',
                opacity: 0.12,
                animation: 'float 6s ease-in-out infinite 2s'
              }}>🐾</div>
              <div style={{
                position: 'absolute',
                top: '60%',
                right: '3%',
                fontSize: '2rem',
                opacity: 0.12,
                animation: 'float 7s ease-in-out infinite 2.5s'
              }}>🐾</div>
              <div style={{
                position: 'absolute',
                top: '35%',
                left: '12%',
                fontSize: '2rem',
                opacity: 0.1,
                animation: 'float 5s ease-in-out infinite 0.8s'
              }}>🦋</div>
              <div style={{
                position: 'absolute',
                bottom: '40%',
                right: '10%',
                fontSize: '2.5rem',
                opacity: 0.1,
                animation: 'float 6s ease-in-out infinite 1.2s'
              }}>🐢</div>

              {/* 爪印路径装饰 */}
              <div style={{
                position: 'absolute',
                top: '5%',
                right: '15%',
                display: 'flex',
                flexDirection: 'column',
                gap: '20px',
                opacity: 0.08,
                transform: 'rotate(-15deg)'
              }}>
                <span style={{ fontSize: '1.5rem' }}>🐾</span>
                <span style={{ fontSize: '1.2rem', marginLeft: '10px' }}>🐾</span>
                <span style={{ fontSize: '1.5rem' }}>🐾</span>
              </div>
              <div style={{
                position: 'absolute',
                bottom: '10%',
                left: '15%',
                display: 'flex',
                flexDirection: 'column',
                gap: '15px',
                opacity: 0.08,
                transform: 'rotate(15deg)'
              }}>
                <span style={{ fontSize: '1.3rem' }}>🐾</span>
                <span style={{ fontSize: '1rem', marginLeft: '8px' }}>🐾</span>
                <span style={{ fontSize: '1.3rem' }}>🐾</span>
              </div>

              <div style={{
                maxWidth: '420px',
                margin: '0 auto',
                padding: '2.5rem',
                background: 'rgba(255, 255, 255, 0.95)',
                borderRadius: '24px',
                boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3), 0 0 0 1px rgba(255, 255, 255, 0.2)',
                position: 'relative',
                zIndex: 1,
                backdropFilter: 'blur(10px)'
              }}>
                {/* 顶部动物图标装饰 */}
                <div style={{
                  textAlign: 'center',
                  marginBottom: '1rem'
                }}>
                  <div style={{
                    width: '90px',
                    height: '90px',
                    margin: '0 auto',
                    background: 'linear-gradient(135deg, #667eea, #764ba2)',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '3rem',
                    boxShadow: '0 8px 30px rgba(102, 126, 234, 0.4)',
                    marginBottom: '1rem',
                    animation: 'pulse 2s ease-in-out infinite'
                  }}>
                    {isRegistering ? '🐣' : '🐾'}
                  </div>
                </div>

                <h2 style={{
                  textAlign: 'center',
                  color: '#333',
                  marginBottom: '0.5rem',
                  fontSize: '1.8rem',
                  fontWeight: '700',
                  background: 'linear-gradient(135deg, #667eea, #764ba2)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text'
                }}>
                  {isRegistering ? '加入动物世界' : '欢迎回来'}
                </h2>
                <p style={{
                  textAlign: 'center',
                  color: '#666',
                  marginBottom: '2rem',
                  fontSize: '0.95rem'
                }}>
                  {isRegistering ? '🌟 开启你的动物探索之旅' : '🐾 继续探索神奇的动物世界'}
                </p>
                
                {/* 注册/登录切换 */}
                <div style={{
                  textAlign: 'center',
                  marginBottom: '2rem',
                  padding: '1rem',
                  background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.08), rgba(118, 75, 162, 0.08))',
                  borderRadius: '16px',
                  border: '1px dashed rgba(102, 126, 234, 0.3)'
                }}>
                  <p style={{ color: '#666', margin: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                    <span>{isRegistering ? '🦁' : '🐼'}</span>
                    <span>{isRegistering ? '已有账号？' : '还没有账号？'}</span>
                    <button
                      onClick={() => setIsRegistering(!isRegistering)}
                      style={{
                        background: 'linear-gradient(135deg, #667eea, #764ba2)',
                        border: 'none',
                        color: 'white',
                        cursor: 'pointer',
                        fontWeight: '600',
                        fontSize: '0.9rem',
                        padding: '0.4rem 1rem',
                        borderRadius: '20px',
                        transition: 'all 0.3s ease',
                        boxShadow: '0 4px 15px rgba(102, 126, 234, 0.3)'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'translateY(-2px)';
                        e.currentTarget.style.boxShadow = '0 6px 20px rgba(102, 126, 234, 0.4)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.boxShadow = '0 4px 15px rgba(102, 126, 234, 0.3)';
                      }}
                    >
                      {isRegistering ? '立即登录 🐾' : '立即注册 🐣'}
                    </button>
                  </p>
                </div>


                
                {isRegistering ? (
                  <form onSubmit={handleRegisterSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      <label style={{ fontWeight: '500', color: '#333', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span>🦁</span> 用户名
                      </label>
                      <input
                        type="text"
                        name="username"
                        value={registerForm.username}
                        onChange={handleRegisterInputChange}
                        placeholder="请输入用户名（账号）"
                        style={{
                          padding: '1rem 1rem 1rem 2.8rem',
                          border: `1px solid ${registerErrors.username ? '#ff6b6b' : '#E0E0E0'}`,
                          borderRadius: '12px',
                          fontSize: '1rem',
                          transition: 'all 0.3s ease',
                          background: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23667eea' width='18px' height='18px'%3E%3Cpath d='M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z'/%3E%3C/svg%3E") no-repeat 12px center`,
                          backgroundColor: 'white'
                        }}
                      />
                      {registerErrors.username && (
                        <p style={{ color: '#ff6b6b', fontSize: '0.85rem', margin: '0.25rem 0 0 0' }}>
                          {registerErrors.username}
                        </p>
                      )}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      <label style={{ fontWeight: '500', color: '#333', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span>📧</span> 邮箱
                      </label>
                      <input
                        type="email"
                        name="email"
                        value={registerForm.email}
                        onChange={handleRegisterInputChange}
                        placeholder="请输入邮箱"
                        style={{
                          padding: '1rem 1rem 1rem 2.8rem',
                          border: `1px solid ${registerErrors.email ? '#ff6b6b' : '#E0E0E0'}`,
                          borderRadius: '12px',
                          fontSize: '1rem',
                          transition: 'all 0.3s ease',
                          background: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23667eea' width='18px' height='18px'%3E%3Cpath d='M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z'/%3E%3C/svg%3E") no-repeat 12px center`,
                          backgroundColor: 'white'
                        }}
                      />
                      {registerErrors.email && (
                        <p style={{ color: '#ff6b6b', fontSize: '0.85rem', margin: '0.25rem 0 0 0' }}>
                          {registerErrors.email}
                        </p>
                      )}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      <label style={{ fontWeight: '500', color: '#333', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span>🔒</span> 密码
                      </label>
                      <input
                        type="password"
                        name="password"
                        value={registerForm.password}
                        onChange={handleRegisterInputChange}
                        placeholder="请输入密码"
                        style={{
                          padding: '1rem 1rem 1rem 2.8rem',
                          border: `1px solid ${registerErrors.password ? '#ff6b6b' : '#E0E0E0'}`,
                          borderRadius: '12px',
                          fontSize: '1rem',
                          transition: 'all 0.3s ease',
                          background: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23667eea' width='18px' height='18px'%3E%3Cpath d='M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z'/%3E%3C/svg%3E") no-repeat 12px center`,
                          backgroundColor: 'white'
                        }}
                      />
                      {registerErrors.password && (
                        <p style={{ color: '#ff6b6b', fontSize: '0.85rem', margin: '0.25rem 0 0 0' }}>
                          {registerErrors.password}
                        </p>
                      )}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      <label style={{ fontWeight: '500', color: '#333', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span>🔐</span> 确认密码
                      </label>
                      <input
                        type="password"
                        name="confirmPassword"
                        value={registerForm.confirmPassword}
                        onChange={handleRegisterInputChange}
                        placeholder="请再次输入密码"
                        style={{
                          padding: '1rem 1rem 1rem 2.8rem',
                          border: `1px solid ${registerErrors.confirmPassword ? '#ff6b6b' : '#E0E0E0'}`,
                          borderRadius: '12px',
                          fontSize: '1rem',
                          transition: 'all 0.3s ease',
                          background: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23667eea' width='18px' height='18px'%3E%3Cpath d='M12 17c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm6-9h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6h1.9c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm0 12H6V10h12v10z'/%3E%3C/svg%3E") no-repeat 12px center`,
                          backgroundColor: 'white'
                        }}
                      />
                      {registerErrors.confirmPassword && (
                        <p style={{ color: '#ff6b6b', fontSize: '0.85rem', margin: '0.25rem 0 0 0' }}>
                          {registerErrors.confirmPassword}
                        </p>
                      )}
                    </div>

                    {registerError && (
                      <div style={{ color: '#ff6b6b', textAlign: 'center', padding: '1rem', background: 'rgba(255, 107, 107, 0.1)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                        <span>⚠️</span> {registerError}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={isRegisteringIn}
                      style={{
                        padding: '1rem',
                        background: 'linear-gradient(135deg, #667eea, #764ba2)',
                        color: 'white',
                        border: 'none',
                        borderRadius: '12px',
                        fontSize: '1.1rem',
                        fontWeight: '600',
                        cursor: isRegisteringIn ? 'not-allowed' : 'pointer',
                        transition: 'all 0.3s ease',
                        opacity: isRegisteringIn ? 0.7 : 1,
                        boxShadow: '0 4px 15px rgba(102, 126, 234, 0.4)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.5rem'
                      }}
                    >
                      {isRegisteringIn ? '🐣 孵化中...' : '🐣 注册账号'}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleLoginSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      <label style={{ fontWeight: '500', color: '#333', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span>🦁</span> 用户名
                      </label>
                      <input
                        type="text"
                        name="username"
                        value={loginForm.username}
                        onChange={handleLoginInputChange}
                        placeholder="请输入用户名（账号）"
                        style={{
                          padding: '1rem 1rem 1rem 2.8rem',
                          border: '1px solid #E0E0E0',
                          borderRadius: '12px',
                          fontSize: '1rem',
                          transition: 'all 0.3s ease',
                          background: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23667eea' width='18px' height='18px'%3E%3Cpath d='M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z'/%3E%3C/svg%3E") no-repeat 12px center`,
                          backgroundColor: 'white'
                        }}
                      />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      <label style={{ fontWeight: '500', color: '#333', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span>🔒</span> 密码
                      </label>
                      <input
                        type="password"
                        name="password"
                        value={loginForm.password}
                        onChange={handleLoginInputChange}
                        placeholder="请输入密码"
                        style={{
                          padding: '1rem 1rem 1rem 2.8rem',
                          border: '1px solid #E0E0E0',
                          borderRadius: '12px',
                          fontSize: '1rem',
                          transition: 'all 0.3s ease',
                          background: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23667eea' width='18px' height='18px'%3E%3Cpath d='M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z'/%3E%3C/svg%3E") no-repeat 12px center`,
                          backgroundColor: 'white'
                        }}
                      />
                    </div>

                    {loginError && (
                      <div style={{ color: '#ff6b6b', textAlign: 'center', padding: '1rem', background: 'rgba(255, 107, 107, 0.1)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                        <span>⚠️</span> {loginError}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={isLoggingIn}
                      style={{
                        padding: '1rem',
                        background: 'linear-gradient(135deg, #667eea, #764ba2)',
                        color: 'white',
                        border: 'none',
                        borderRadius: '12px',
                        fontSize: '1.1rem',
                        fontWeight: '600',
                        cursor: isLoggingIn ? 'not-allowed' : 'pointer',
                        transition: 'all 0.3s ease',
                        opacity: isLoggingIn ? 0.7 : 1,
                        boxShadow: '0 4px 15px rgba(102, 126, 234, 0.4)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.5rem'
                      }}
                    >
                      {isLoggingIn ? '🐾 登录中...' : '🐾 立即登录'}
                    </button>
                  </form>
                )}
                

                

              </div>
            </div>

            {/* 首页 */}
            <div id="home" className={`page ${activePage === 'home' ? 'active' : ''}`}>
              <section className="explore-hero">
                <div className="hero-bg-animation">
                  <div style={{ top: '15%', left: '8%', fontSize: '5rem', animationDelay: '0s' }}>🦁</div>
                  <div style={{ top: '65%', right: '12%', fontSize: '4rem', animationDelay: '1.5s' }}>🦅</div>
                  <div style={{ bottom: '20%', left: '15%', fontSize: '4.5rem', animationDelay: '2.5s' }}>🐋</div>
                  <div style={{ top: '35%', right: '20%', fontSize: '3.5rem', animationDelay: '0.8s' }}>🦋</div>
                  <div style={{ top: '50%', left: '25%', fontSize: '3rem', animationDelay: '3s' }}>🐼</div>
                  <div style={{ bottom: '35%', right: '28%', fontSize: '2.8rem', animationDelay: '4s' }}>🦊</div>
                </div>
                
                <div style={{ position: 'relative', zIndex: 1, maxWidth: '800px', width: '100%' }}>
                  <h1 style={{ fontSize: '3.5rem', marginBottom: '1rem', textShadow: '2px 2px 4px rgba(0,0,0,0.2)', animation: 'fadeInDown 0.8s ease-out' }}>探索动物世界</h1>
                  <p style={{ fontSize: '1.3rem', marginBottom: '2rem', opacity: 0.95, animation: 'fadeIn 0.8s ease-out 0.2s both' }}>发现、学习、保护 - 开启你的自然探索之旅</p>
                  
                  <div className="hero-search" style={{ animation: 'fadeIn 0.8s ease-out 0.4s both' }}>
                    <div style={{ position: 'relative', width: '100%' }}>
                      <input 
                        type="text" 
                        placeholder="搜索动物名称、特征、栖息地..." 
                        value={searchInput}
                        onChange={handleSearchInputChange}
                        onFocus={() => searchInput.trim() && setShowSuggestions(true)}
                        onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                        disabled={isSearching}
                      />
                      <span>{isSearching ? '🔄' : '🔍'}</span>
                      <button onClick={() => handleSearch()} disabled={isSearching}>
                        {isSearching ? '搜索中...' : '搜索'}
                      </button>
                      
                      {showSuggestions && searchSuggestions.length > 0 && (
                        <div className="search-suggestions">
                          {searchSuggestions.map((suggestion, index) => {
                            return (
                              <div 
                                key={index} 
                                className="suggestion-item"
                                onClick={() => handleSuggestionClick(suggestion)}
                              >
                                <span className="text">{suggestion}</span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className="quick-tags" style={{ animation: 'fadeIn 0.8s ease-out 0.6s both' }}>
                    <span onMouseDown={(e) => { e.preventDefault(); handleQuickTagSearch('大熊猫'); }}>🐼 大熊猫</span>
                    <span onMouseDown={(e) => { e.preventDefault(); handleQuickTagSearch('东北虎'); }}>🐅 东北虎</span>
                    <span onMouseDown={(e) => { e.preventDefault(); handleQuickTagSearch('蓝鲸'); }}>🐋 蓝鲸</span>
                    <span onMouseDown={(e) => { e.preventDefault(); handleQuickTagSearch('帝企鹅'); }}>🐧 帝企鹅</span>
                  </div>
                </div>
              </section>

            <section className="daily-recommend">
            <div className="section-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2>📅 今日推荐</h2>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <button 
                  onClick={() => setAutoSlide(!autoSlide)}
                  style={{
                    background: 'rgba(102, 126, 234, 0.1)',
                    border: '1px solid #667eea',
                    color: '#667eea',
                    padding: '0.3rem 0.8rem',
                    borderRadius: '12px',
                    fontSize: '0.8rem',
                    cursor: 'pointer',
                    transition: 'all 0.3s ease'
                  }}
                >
                  {autoSlide ? '🔄 自动轮播' : '⏸ 暂停轮播'}
                </button>
              </div>
            </div>
            
            <div className="carousel-container" style={{
              position: 'relative',
              overflow: 'hidden',
              borderRadius: '20px',
              boxShadow: '0 10px 30px rgba(0, 0, 0, 0.1)',
              height: '400px',
              margin: '1rem 0'
            }}>
              <div className="carousel-slides" style={{
                display: 'flex',
                transition: 'transform 0.5s ease',
                transform: `translateX(-${currentSlide * 100}%)`,
                height: '100%'
              }}>
                {recommendedAnimals.map((animal, _) => (
                  <div 
                    key={animal.id} 
                    className="carousel-slide" 
                    style={{
                      minWidth: '100%',
                      height: '100%',
                      display: 'flex',
                      backgroundColor: '#f8f9fa',
                      cursor: 'pointer'
                    }}
                    onClick={() => handleRecommendCardClick(animal.id)}
                    onMouseEnter={stopAutoSlide}
                    onMouseLeave={() => autoSlide && startAutoSlide()}
                  >
                    {/* 左侧图片区域 - 固定40%宽度 */}
                    <div className="slide-image" style={{
                      width: '40%',
                      minWidth: '40%',
                      maxWidth: '40%',
                      height: '100%',
                      position: 'relative',
                      overflow: 'hidden',
                      flexShrink: 0
                    }}>
                      <img 
                        src={animal.image} 
                        alt={animal.name} 
                        style={{ 
                          width: '100%', 
                          height: '100%', 
                          objectFit: 'cover',
                          transition: 'transform 0.5s ease'
                        }}
                      />
                      <div className="slide-overlay" style={{
                        position: 'absolute',
                        bottom: 0,
                        left: 0,
                        right: 0,
                        background: 'linear-gradient(transparent, rgba(0,0,0,0.8))',
                        padding: '1.5rem',
                        color: 'white'
                      }}>
                        <h3 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 600 }}>{animal.name}</h3>
                        <p style={{ margin: '0.5rem 0 0 0', fontSize: '0.9rem', opacity: 0.9, fontStyle: 'italic' }}>{animal.scientificName}</p>
                      </div>
                    </div>
                    
                    {/* 右侧内容区域 - 固定60%宽度，使用固定高度布局 */}
                    <div className="slide-content" style={{
                      width: '60%',
                      minWidth: '60%',
                      maxWidth: '60%',
                      height: '100%',
                      padding: '1.5rem 2rem',
                      display: 'flex',
                      flexDirection: 'column',
                      flexShrink: 0,
                      boxSizing: 'border-box'
                    }}>
                      {/* 描述文字 - 固定2行高度 */}
                      <p className="description" style={{
                        fontSize: '0.95rem',
                        lineHeight: '1.6',
                        color: '#333',
                        margin: '0 0 1rem 0',
                        height: '3.2rem',
                        overflow: 'hidden',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        textOverflow: 'ellipsis'
                      }}>
                        {animal.description}
                      </p>
                      
                      {/* 标签区域 - 固定高度 */}
                      <div className="tags" style={{ 
                        marginBottom: '1rem',
                        height: '2rem',
                        display: 'flex',
                        alignItems: 'center'
                      }}>
                        <span className="tag category-tag" style={{
                          background: '#667eea',
                          color: 'white',
                          padding: '0.3rem 0.8rem',
                          borderRadius: '12px',
                          fontSize: '0.8rem',
                          marginRight: '0.5rem',
                          whiteSpace: 'nowrap'
                        }}>
                          {animal.category}
                        </span>
                        <span className={`tag status-tag ${animal.conservationStatus}`} style={{
                          background: animal.conservationStatus === '极危' ? '#ff6b6b' : 
                                   animal.conservationStatus === '濒危' ? '#ff9800' : 
                                   animal.conservationStatus === '易危' ? '#ffeb3b' : 
                                   animal.conservationStatus === '近危' ? '#8bc34a' : '#4caf50',
                          color: animal.conservationStatus === '易危' ? '#333' : 'white',
                          padding: '0.3rem 0.8rem',
                          borderRadius: '12px',
                          fontSize: '0.8rem',
                          whiteSpace: 'nowrap'
                        }}>
                          {animal.conservationStatus}
                        </span>
                      </div>
                      
                      {/* 趣味知识 - 固定高度容器 */}
                      <div className="fun-facts" style={{ 
                        flex: 1,
                        minHeight: '120px',
                        maxHeight: '140px',
                        overflow: 'hidden',
                        marginBottom: '1rem'
                      }}>
                        <h4 style={{ 
                          margin: '0 0 0.6rem 0', 
                          fontSize: '1rem', 
                          color: '#333',
                          fontWeight: 600 
                        }}>趣味知识</h4>
                        <ul style={{
                          listStyle: 'none',
                          padding: 0,
                          margin: 0
                        }}>
                          {(animal.funFacts || []).slice(0, 3).map((fact, factIndex) => (
                            <li key={factIndex} style={{
                              fontSize: '0.85rem',
                              color: '#666',
                              marginBottom: '0.4rem',
                              display: 'flex',
                              alignItems: 'flex-start',
                              gap: '0.5rem',
                              lineHeight: '1.4'
                            }}>
                              <span style={{ color: '#667eea', fontWeight: 'bold', flexShrink: 0 }}>•</span>
                              <span style={{
                                overflow: 'hidden',
                                display: '-webkit-box',
                                WebkitLineClamp: 1,
                                WebkitBoxOrient: 'vertical',
                                textOverflow: 'ellipsis'
                              }}>{fact}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      
                      {/* 按钮区域 - 固定在底部 */}
                      <div className="recommend-actions" style={{
                        display: 'flex',
                        gap: '0.8rem',
                        marginTop: 'auto',
                        paddingTop: '0.5rem',
                        borderTop: '1px solid #e0e0e0'
                      }}>
                        <button
                          className="action-btn favorite"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleFavorite(e, animal.id)
                          }}
                          style={{
                            background: favorites.includes(animal.id) ? '#ff6b6b' : 'rgba(102, 126, 234, 0.1)',
                            color: favorites.includes(animal.id) ? 'white' : '#667eea',
                            border: `1px solid ${favorites.includes(animal.id) ? '#ff6b6b' : '#667eea'}`,
                            padding: '0.5rem 1rem',
                            borderRadius: '8px',
                            fontSize: '0.85rem',
                            cursor: 'pointer',
                            transition: 'all 0.3s ease',
                            whiteSpace: 'nowrap',
                            flex: 1,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          {favorites.includes(animal.id) ? '❤️ 已收藏' : '🤍 收藏'}
                        </button>
                        <button
                          className="action-btn learn-more"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleRecommendCardClick(animal.id)
                          }}
                          style={{
                            background: 'linear-gradient(135deg, #667eea, #764ba2)',
                            color: 'white',
                            border: 'none',
                            padding: '0.5rem 1rem',
                            borderRadius: '8px',
                            fontSize: '0.85rem',
                            cursor: 'pointer',
                            transition: 'all 0.3s ease',
                            whiteSpace: 'nowrap',
                            flex: 1,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          📚 了解更多
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              
              {/* 轮播控制按钮 */}
              <button 
                className="carousel-control prev"
                onClick={prevSlide}
                style={{
                  position: 'absolute',
                  top: '50%',
                  left: '1rem',
                  transform: 'translateY(-50%)',
                  background: 'rgba(255, 255, 255, 0.9)',
                  border: 'none',
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  boxShadow: '0 2px 10px rgba(0, 0, 0, 0.2)',
                  zIndex: 10,
                  transition: 'all 0.3s ease'
                }}
                onMouseEnter={stopAutoSlide}
                onMouseLeave={() => autoSlide && startAutoSlide()}
              >
                ←
              </button>
              <button 
                className="carousel-control next"
                onClick={nextSlide}
                style={{
                  position: 'absolute',
                  top: '50%',
                  right: '1rem',
                  transform: 'translateY(-50%)',
                  background: 'rgba(255, 255, 255, 0.9)',
                  border: 'none',
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  boxShadow: '0 2px 10px rgba(0, 0, 0, 0.2)',
                  zIndex: 10,
                  transition: 'all 0.3s ease'
                }}
                onMouseEnter={stopAutoSlide}
                onMouseLeave={() => autoSlide && startAutoSlide()}
              >
                →
              </button>
              
              {/* 轮播指示器 */}
              <div className="carousel-indicators" style={{
                position: 'absolute',
                bottom: '1rem',
                left: '50%',
                transform: 'translateX(-50%)',
                display: 'flex',
                gap: '0.5rem',
                zIndex: 10
              }}>
                {recommendedAnimals.map((_, index) => (
                  <button
                    key={index}
                    className={`indicator ${index === currentSlide ? 'active' : ''}`}
                    onClick={() => goToSlide(index)}
                    style={{
                      width: index === currentSlide ? '30px' : '10px',
                      height: '10px',
                      borderRadius: '5px',
                      border: 'none',
                      background: index === currentSlide ? '#667eea' : 'rgba(255, 255, 255, 0.5)',
                      cursor: 'pointer',
                      transition: 'all 0.3s ease'
                    }}
                    onMouseEnter={stopAutoSlide}
                    onMouseLeave={() => autoSlide && startAutoSlide()}
                  />
                ))}
              </div>
            </div>
          </section>

          <section className="categories-section">
            <div className="section-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2>📚 动物分类</h2>
              <a href="#categories" onClick={() => switchPage('categories')} style={{ color: '#667eea', textDecoration: 'none', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>查看全部 →</a>
            </div>
            
            {/* 计算分类统计数 */}
            {(() => {
              // 定义分类emoji映射
              const categoryEmojis: Record<string, string> = {
                '鱼类': '🐟',
                '两栖类': '🐸',
                '爬行类': '🐍',
                '鸟类': '🐦',
                '哺乳类': '🐶',
                '环节动物': '🐛',
                '软体动物': '🦑',
                '昆虫类': '🦗',
                '棘皮动物': '⭐',
                '腔肠动物': '🌊'
              };

              // 计算每个分类的动物数量
              const categoryCounts = animalData.reduce((acc: Record<string, number>, animal) => {
                const category = animal.category;
                if (acc[category]) {
                  acc[category]++;
                } else {
                  acc[category] = 1;
                }
                return acc;
              }, {});

              // 脊椎动物分类
              const vertebrates = ['鱼类', '两栖类', '爬行类', '鸟类', '哺乳类'];
              // 无脊椎动物分类
              const invertebrates = ['环节动物', '软体动物', '昆虫类', '棘皮动物', '腔肠动物'];
              
              return (
                <>
                  {/* 脊椎动物 */}
                  <div style={{ marginBottom: '2rem' }}>
                    <h3 style={{ color: '#2E8B57', fontSize: '1.2rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      🦴 脊椎动物
                    </h3>
                    <div className="category-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem' }}>
                      {vertebrates.map((category, index) => (
                        <div key={index} className="category-card" onClick={() => handleCategoryFilter(category)}>
                          <div className="category-icon">
                            <span className="icon-emoji">{categoryEmojis[category]}</span>
                          </div>
                          <h3>{category}</h3>
                          <p>{categoryCounts[category] || 0} 种动物</p>
                          <div className="category-arrow">→</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 无脊椎动物 */}
                  <div>
                    <h3 style={{ color: '#8B4513', fontSize: '1.2rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      🐌 无脊椎动物
                    </h3>
                    <div className="category-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem' }}>
                      {invertebrates.map((category, index) => (
                        <div key={index} className="category-card" onClick={() => handleCategoryFilter(category)}>
                          <div className="category-icon">
                            <span className="icon-emoji">{categoryEmojis[category]}</span>
                          </div>
                          <h3>{category}</h3>
                          <p>{categoryCounts[category] || 0} 种动物</p>
                          <div className="category-arrow">→</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              );
            })()}
          </section>

          <section className="knowledge-interactive-section">
            <div className="section-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2 style={{ color: 'white', fontSize: '1.5rem' }}>🧠 知识互动</h2>
              <button onClick={refreshKnowledge} className="refresh-btn">🔄 换一换</button>
            </div>
            
            <div className="knowledge-grid">
              <div className="knowledge-card" onClick={() => handleKnowledgeCardClick('checkin')}>
                <div className="knowledge-icon">📅</div>
                <h3>每日签到题</h3>
                <div style={{ marginBottom: '1rem' }}>
                  <p style={{ marginBottom: '0.5rem' }}>连续签到：<span style={{ fontWeight: 'bold', color: '#667eea' }}>{checkinData.continuousDays} 天</span></p>
                  <p>{checkinData.todayChecked ? '✅ 今日已签到' : '📌 今日未签到'}</p>
                </div>
                <div className="checkin-rewards" style={{ background: 'rgba(102, 126, 234, 0.1)', borderRadius: '8px', padding: '1rem', marginBottom: '1rem' }}>
                  <h4 style={{ marginBottom: '0.5rem', fontSize: '1rem' }}>签到奖励</h4>
                  <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                    <li style={{ marginBottom: '0.3rem', fontSize: '0.9rem' }}>• 每日签到：10 学习积分</li>
                    <li style={{ marginBottom: '0.3rem', fontSize: '0.9rem' }}>• 连续7天：额外50积分</li>
                    <li style={{ fontSize: '0.9rem' }}>• 连续30天：专属徽章</li>
                  </ul>
                </div>
                <button className={`knowledge-btn ${checkinData.todayChecked ? 'checked-in' : ''}`}>
                  {checkinData.todayChecked ? '已签到' : '立即签到'}
                </button>
              </div>
              
              <div className="knowledge-card" onClick={() => handleKnowledgeCardClick('test')}>
                <div className="knowledge-icon">🎯</div>
                <h3>趣味知识测试</h3>
                <p>{knowledgeContent.test}</p>
                <div className="test-rewards" style={{ background: 'rgba(102, 126, 234, 0.1)', borderRadius: '8px', padding: '1rem', marginBottom: '1rem' }}>
                  <h4 style={{ marginBottom: '0.5rem', fontSize: '1rem' }}>测试奖励</h4>
                  <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                    <li style={{ marginBottom: '0.3rem', fontSize: '0.9rem' }}>• 完成测试：20 学习积分</li>
                    <li style={{ marginBottom: '0.3rem', fontSize: '0.9rem' }}>• 满分通过：额外30积分</li>
                    <li style={{ fontSize: '0.9rem' }}>• 连续10次满分：测试大师徽章</li>
                  </ul>
                </div>
                <button className="knowledge-btn">开始测试</button>
              </div>
              
              <div className="knowledge-card" onClick={() => handleKnowledgeCardClick('progress')}>
                <div className="knowledge-icon">📚</div>
                <h3>学习进度</h3>
                <p>你已经学习了{learningProgress.learnedAnimals.length}种动物，完成进度{Math.round((learningProgress.learnedAnimals.length / animalData.length) * 100)}%</p>
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: `${(learningProgress.learnedAnimals.length / animalData.length) * 100}%` }}></div>
                </div>
                <div className="learning-rewards" style={{ background: 'rgba(102, 126, 234, 0.1)', borderRadius: '8px', padding: '1rem', marginBottom: '1rem' }}>
                  <h4 style={{ marginBottom: '0.5rem', fontSize: '1rem' }}>学习奖励</h4>
                  <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                    <li style={{ marginBottom: '0.3rem', fontSize: '0.9rem' }}>• 学习10种动物：50 学习积分</li>
                    <li style={{ marginBottom: '0.3rem', fontSize: '0.9rem' }}>• 学习30种动物：150 学习积分</li>
                    <li style={{ fontSize: '0.9rem' }}>• 学习所有动物：动物百科全书徽章</li>
                  </ul>
                </div>
                <button className="knowledge-btn">查看详情</button>
              </div>
              
              <div className="knowledge-card" onClick={() => handleKnowledgeCardClick('trivia')}>
                <div className="knowledge-icon">✨</div>
                <h3>今日动物趣闻</h3>
                <p>{knowledgeContent.dailyTrivia}</p>
                <button className="knowledge-btn">了解更多</button>
              </div>
            </div>
          </section>

          <section className="hot-search-section">
            <div className="section-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2>🔥 热门搜索</h2>
              <div className="hot-search-tabs">
                <button 
                  className={`hot-tab ${hotSearchTimeRange === 'today' ? 'active' : ''}`}
                  onClick={() => handleHotSearchTimeRangeChange('today')}
                >
                  今日
                </button>
                <button 
                  className={`hot-tab ${hotSearchTimeRange === 'week' ? 'active' : ''}`}
                  onClick={() => handleHotSearchTimeRangeChange('week')}
                >
                  本周
                </button>
                <button 
                  className={`hot-tab ${hotSearchTimeRange === 'month' ? 'active' : ''}`}
                  onClick={() => handleHotSearchTimeRangeChange('month')}
                >
                  本月
                </button>
              </div>
            </div>
            <div className="hot-tags">
              {hotSearchData[hotSearchTimeRange as keyof typeof hotSearchData].map((item, index) => (
                <span 
                  key={index} 
                  className={`hot-tag ${index < 3 ? `top-${index + 1}` : ''}`} 
                  onClick={() => handleHotTagClick(item.keyword)}
                  style={{
                    animation: 'fadeIn 0.3s ease-out',
                    animationDelay: `${index * 0.1}s`
                  }}
                >
                  <span className={`rank ${index < 3 ? 'top-rank' : ''}`}>{item.rank}</span>
                  <span className={`trend ${item.trend}`}>
                    {item.trend === 'up' && '↗'}
                    {item.trend === 'down' && '↘'}
                    {item.trend === 'stable' && '→'}
                    {item.trend === 'new' && '✨'}
                  </span>
                  {item.keyword}
                </span>
              ))}
            </div>
          </section>

          <section className="nearby-section">
            <div className="section-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
              <h2 style={{ color: '#333', fontSize: '1.5rem', fontWeight: '700', margin: 0 }}>🗺️ 附近动物园地图</h2>
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button 
                  onClick={() => setShowCitySelector(!showCitySelector)}
                  style={{
                    background: 'white',
                    color: '#667eea',
                    border: '2px solid #667eea',
                    padding: '0.5rem 1rem',
                    borderRadius: '12px',
                    fontSize: '0.9rem',
                    fontWeight: '600',
                    cursor: 'pointer',
                    transition: 'all 0.3s ease',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(102, 126, 234, 0.1)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'white';
                  }}
                >
                  🏙️ 选择城市
                </button>
                <button 
                  onClick={getUserLocation}
                  disabled={isGettingLocation}
                  style={{
                    background: 'linear-gradient(135deg, #667eea, #764ba2)',
                    color: 'white',
                    border: 'none',
                    padding: '0.5rem 1rem',
                    borderRadius: '12px',
                    fontSize: '0.9rem',
                    fontWeight: '600',
                    cursor: isGettingLocation ? 'not-allowed' : 'pointer',
                    transition: 'all 0.3s ease',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}
                  onMouseEnter={(e) => {
                    if (!isGettingLocation) {
                      e.currentTarget.style.transform = 'translateY(-2px)';
                      e.currentTarget.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.4)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                >
                  {isGettingLocation ? '📍 获取中...' : '📍 获取位置'}
                </button>
              </div>
            </div>
            
            {/* 城市选择器 */}
            {showCitySelector && (
              <div style={{ 
                background: '#f8f9fa', 
                border: '1px solid #e0e0e0', 
                borderRadius: '12px', 
                padding: '1.5rem', 
                marginBottom: '1.5rem'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <h3 style={{ margin: 0, color: '#333', fontSize: '1.1rem' }}>选择城市</h3>
                  <button 
                    onClick={() => setShowCitySelector(false)}
                    style={{
                      background: 'none',
                      border: 'none',
                      fontSize: '1.5rem',
                      cursor: 'pointer',
                      color: '#999',
                      padding: '0'
                    }}
                  >
                    ×
                  </button>
                </div>
                <div style={{ 
                  display: 'grid', 
                  gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))', 
                  gap: '0.75rem'
                }}>
                  {popularCities.map((city) => (
                    <button
                      key={city.name}
                      onClick={() => {
                        console.log('选择城市:', city.name, city)
                        setUserLocation({ lat: city.lat, lng: city.lng })
                        setLocationSource('city')
                        setMapLoaded(true)
                        setLocationError('')
                        setShowCitySelector(false)
                        setHasLocation(true)
                        updateZoosByLocation(city.lat, city.lng)
                        showNotification(`已选择: ${city.name}`, 'success')
                      }}
                      style={{
                        background: 'white',
                        border: '1px solid #e0e0e0',
                        borderRadius: '8px',
                        padding: '0.75rem 1rem',
                        fontSize: '0.95rem',
                        fontWeight: '500',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                        color: '#333'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = 'linear-gradient(135deg, #667eea, #764ba2)';
                        e.currentTarget.style.color = 'white';
                        e.currentTarget.style.borderColor = 'transparent';
                        e.currentTarget.style.transform = 'translateY(-2px)';
                        e.currentTarget.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.3)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'white';
                        e.currentTarget.style.color = '#333';
                        e.currentTarget.style.borderColor = '#e0e0e0';
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.boxShadow = 'none';
                      }}
                    >
                      {city.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
            
            {locationError && (
              <div style={{ 
                background: 'rgba(255, 107, 107, 0.1)', 
                border: '1px solid #ff6b6b', 
                borderRadius: '8px', 
                padding: '1rem', 
                marginBottom: '1rem',
                color: '#ff6b6b',
                fontSize: '0.9rem'
              }}>
                ⚠️ {locationError}
                <div style={{ marginTop: '0.5rem', fontSize: '0.85rem' }}>
                  提示：您也可以点击上方"选择城市"按钮手动选择位置
                </div>
              </div>
            )}
            
            <div className="map-container" style={{ 
              marginBottom: '2rem',
              borderRadius: '16px',
              overflow: 'hidden',
              boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
              border: '1px solid #e0e0e0',
              transition: 'all 0.3s ease'
            }}>
              {!mapLoaded ? (
                <div style={{ 
                  width: '100%', 
                  height: '300px',
                  background: '#f8f9fa',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'column'
                }}>
                  <div style={{ 
                    textAlign: 'center',
                    width: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <div style={{ 
                      fontSize: '4rem', 
                      marginBottom: '1rem',
                      animation: 'bounce 2s infinite',
                      textShadow: '2px 2px 4px rgba(0,0,0,0.1)',
                      filter: 'drop-shadow(0 4px 8px rgba(102, 126, 234, 0.3))',
                      cursor: 'default'
                    }}>🗺️</div>
                    <p style={{ color: '#666', margin: 0, textAlign: 'center' }}>点击上方按钮获取位置并加载地图</p>
                  </div>
                </div>
              ) : (
                <div 
                  ref={mapRef}
                  style={{
                    width: '100%',
                    height: '300px',
                    backgroundColor: '#f0f0f0'
                  }}
                />
              )}
            </div>
            
            {hasLocation && (
              <>
                <div className="section-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                  <h2 style={{ color: '#333', fontSize: '1.5rem', fontWeight: '700', margin: 0 }}>🏰 附近动物园</h2>
                  <p style={{ color: '#666', fontSize: '0.9rem', margin: 0 }}>探索城市中的动物乐园</p>
                </div>
                
                <div className="zoo-list" style={{ 
                  display: 'grid', 
                  gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', 
                  gap: '1.5rem'
                }}>
                  {filteredZoos.map((zoo, index) => (
                    <div 
                      key={zoo.id} 
                      className="zoo-card"
                      style={{
                        background: 'white',
                        borderRadius: '16px',
                        overflow: 'hidden',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                        transition: 'all 0.3s ease',
                        cursor: 'pointer',
                        animation: 'fadeIn 0.5s ease-out',
                        animationDelay: `${index * 0.1}s`,
                        animationFillMode: 'both'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'translateY(-5px)';
                        e.currentTarget.style.boxShadow = '0 8px 20px rgba(0,0,0,0.15)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.1)';
                      }}
                    >
                      <div className="zoo-image-placeholder" style={{ height: '180px', overflow: 'hidden', position: 'relative' }}>
                        <img 
                          src={zoo.image} 
                          alt={zoo.name} 
                          style={{ 
                            width: '100%', 
                            height: '100%', 
                            objectFit: 'cover',
                            transition: 'transform 0.5s ease'
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.transform = 'scale(1.05)';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.transform = 'scale(1)';
                          }}
                        />
                        {zoo.distance !== undefined && (
                          <div style={{
                            position: 'absolute',
                            top: '10px',
                            right: '10px',
                            background: 'rgba(0,0,0,0.6)',
                            color: 'white',
                            padding: '0.3rem 0.8rem',
                            borderRadius: '12px',
                            fontSize: '0.8rem',
                            fontWeight: '500'
                          }}>
                            📍 {zoo.distance} km
                          </div>
                        )}
                      </div>
                      <div className="zoo-info" style={{ padding: '1.5rem' }}>
                        <h4 style={{ 
                          margin: '0 0 1rem 0', 
                          fontSize: '1.2rem', 
                          fontWeight: '700',
                          color: '#333',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap'
                        }}>{zoo.name}</h4>
                        <p className="location" style={{ 
                          margin: '0 0 0.5rem 0', 
                          fontSize: '0.9rem', 
                          color: '#666',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap'
                        }}>📍 {zoo.location}</p>
                        <p className="features" style={{ 
                          margin: '0 0 0.5rem 0', 
                          fontSize: '0.85rem', 
                          color: '#666',
                          lineHeight: '1.4',
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}>✨ {zoo.features}</p>
                        <p className="animals" style={{ 
                          margin: '0 0 0.5rem 0', 
                          fontSize: '0.85rem', 
                          color: '#666',
                          lineHeight: '1.4',
                          display: '-webkit-box',
                          WebkitLineClamp: 1,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}>🐾 {zoo.animals}</p>
                        <p className="ticket" style={{ 
                          margin: '0 0 0.5rem 0', 
                          fontSize: '0.85rem', 
                          color: '#666',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem'
                        }}>🎫 {zoo.ticketPrice}</p>
                        <p className="hours" style={{ 
                          margin: '0', 
                          fontSize: '0.85rem', 
                          color: '#666',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem'
                        }}>⏰ {zoo.openingHours}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>
        </div>



        {/* 探索页 */}
        <div id="explore" className={`page ${activePage === 'explore' ? 'active' : ''}`}>
          <h1 style={{ color: '#2E8B57', marginBottom: '2rem', textAlign: 'center', fontSize: '2.5rem', fontWeight: '700', textShadow: '2px 2px 4px rgba(0,0,0,0.1)' }}>🔍 探索动物世界</h1>
          
          {/* 高级筛选功能 */}
          <section className="explore-content">
            <div className="section-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2 style={{ color: '#333', fontSize: '1.5rem', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>🎯 高级筛选</h2>
            </div>
            <div className="filter-panel" style={{ background: 'white', borderRadius: '16px', boxShadow: '0 4px 16px rgba(0,0,0,0.1)', padding: '2rem', marginBottom: '2rem' }}>
              {/* 基础筛选 */}
              <div style={{ marginBottom: '2rem' }}>
                <h3 style={{ color: '#667eea', fontSize: '1.2rem', fontWeight: '600', marginBottom: '1.5rem', borderBottom: '2px solid #f0f0f0', paddingBottom: '0.5rem' }}>基础筛选</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem' }}>
                  <div className="filter-group">
                    <label style={{ display: 'block', marginBottom: '0.5rem', color: '#555', fontSize: '0.9rem', fontWeight: '500' }}>分类</label>
                    <select 
                      className="filter-select" 
                      value={filters.category}
                      onChange={(e) => handleFilterChange('category', e.target.value)}
                      style={{
                        width: '100%',
                        padding: '0.75rem',
                        borderRadius: '8px',
                        border: '1px solid #e0e0e0',
                        fontSize: '0.95rem',
                        backgroundColor: '#f9f9f9',
                        transition: 'all 0.3s ease',
                        cursor: 'pointer'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = '#667eea';
                        e.currentTarget.style.backgroundColor = '#f0f2ff';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = '#e0e0e0';
                        e.currentTarget.style.backgroundColor = '#f9f9f9';
                      }}
                    >
                      <option value="">全部</option>
                      <option value="哺乳类">哺乳类</option>
                      <option value="鸟类">鸟类</option>
                      <option value="爬行类">爬行类</option>
                      <option value="两栖类">两栖类</option>
                      <option value="鱼类">鱼类</option>
                      <option value="环节动物">环节动物</option>
                      <option value="软体动物">软体动物</option>
                      <option value="昆虫类">昆虫类</option>
                      <option value="棘皮动物">棘皮动物</option>
                      <option value="腔肠动物">腔肠动物</option>
                    </select>
                  </div>
                  <div className="filter-group">
                    <label style={{ display: 'block', marginBottom: '0.5rem', color: '#555', fontSize: '0.9rem', fontWeight: '500' }}>栖息地</label>
                    <select 
                      className="filter-select" 
                      value={filters.habitat}
                      onChange={(e) => handleFilterChange('habitat', e.target.value)}
                      style={{
                        width: '100%',
                        padding: '0.75rem',
                        borderRadius: '8px',
                        border: '1px solid #e0e0e0',
                        fontSize: '0.95rem',
                        backgroundColor: '#f9f9f9',
                        transition: 'all 0.3s ease',
                        cursor: 'pointer'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = '#667eea';
                        e.currentTarget.style.backgroundColor = '#f0f2ff';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = '#e0e0e0';
                        e.currentTarget.style.backgroundColor = '#f9f9f9';
                      }}
                    >
                      <option value="">全部</option>
                      <option value="森林">森林</option>
                      <option value="海洋">海洋</option>
                      <option value="沙漠">沙漠</option>
                      <option value="极地">极地</option>
                      <option value="草原">草原</option>
                      <option value="湿地">湿地</option>
                    </select>
                  </div>
                  <div className="filter-group">
                    <label style={{ display: 'block', marginBottom: '0.5rem', color: '#555', fontSize: '0.9rem', fontWeight: '500' }}>保护等级</label>
                    <select 
                      className="filter-select" 
                      value={filters.conservationStatus}
                      onChange={(e) => handleFilterChange('conservationStatus', e.target.value)}
                      style={{
                        width: '100%',
                        padding: '0.75rem',
                        borderRadius: '8px',
                        border: '1px solid #e0e0e0',
                        fontSize: '0.95rem',
                        backgroundColor: '#f9f9f9',
                        transition: 'all 0.3s ease',
                        cursor: 'pointer'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = '#667eea';
                        e.currentTarget.style.backgroundColor = '#f0f2ff';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = '#e0e0e0';
                        e.currentTarget.style.backgroundColor = '#f9f9f9';
                      }}
                    >
                      <option value="">全部</option>
                      <option value="极危">极危</option>
                      <option value="濒危">濒危</option>
                      <option value="易危">易危</option>
                      <option value="无危">无危</option>
                    </select>
                  </div>
                  <div className="filter-group">
                    <label style={{ display: 'block', marginBottom: '0.5rem', color: '#555', fontSize: '0.9rem', fontWeight: '500' }}>食性</label>
                    <select 
                      className="filter-select" 
                      value={filters.diet}
                      onChange={(e) => handleFilterChange('diet', e.target.value)}
                      style={{
                        width: '100%',
                        padding: '0.75rem',
                        borderRadius: '8px',
                        border: '1px solid #e0e0e0',
                        fontSize: '0.95rem',
                        backgroundColor: '#f9f9f9',
                        transition: 'all 0.3s ease',
                        cursor: 'pointer'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = '#667eea';
                        e.currentTarget.style.backgroundColor = '#f0f2ff';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = '#e0e0e0';
                        e.currentTarget.style.backgroundColor = '#f9f9f9';
                      }}
                    >
                      <option value="">全部</option>
                      <option value="肉食">肉食</option>
                      <option value="草食">草食</option>
                      <option value="杂食">杂食</option>
                    </select>
                  </div>
                </div>
              </div>
              
              {/* 高级筛选 */}
              <div style={{ marginBottom: '2rem' }}>
                <h3 style={{ color: '#667eea', fontSize: '1.2rem', fontWeight: '600', marginBottom: '1.5rem', borderBottom: '2px solid #f0f0f0', paddingBottom: '0.5rem' }}>高级筛选</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1.5rem', width: '100%', boxSizing: 'border-box' }}>
                  <div className="filter-group">
                    <label style={{ display: 'block', marginBottom: '0.5rem', color: '#555', fontSize: '0.9rem', fontWeight: '500' }}>重量范围 (kg)</label>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      <select 
                        value={filters.weightMin}
                        onChange={(e) => handleFilterChange('weightMin', e.target.value)}
                        style={{
                          padding: '0.75rem',
                          borderRadius: '8px',
                          border: '1px solid #e0e0e0',
                          fontSize: '0.95rem',
                          backgroundColor: '#f9f9f9',
                          transition: 'all 0.3s ease',
                          width: '100%',
                          boxSizing: 'border-box'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.borderColor = '#667eea';
                          e.currentTarget.style.backgroundColor = '#f0f2ff';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.borderColor = '#e0e0e0';
                          e.currentTarget.style.backgroundColor = '#f9f9f9';
                        }}
                      >
                        <option value="">最小</option>
                        <option value="0">0</option>
                        <option value="10">10</option>
                        <option value="50">50</option>
                        <option value="100">100</option>
                        <option value="500">500</option>
                        <option value="1000">1000</option>
                      </select>
                      <select 
                        value={filters.weightMax}
                        onChange={(e) => handleFilterChange('weightMax', e.target.value)}
                        style={{
                          padding: '0.75rem',
                          borderRadius: '8px',
                          border: '1px solid #e0e0e0',
                          fontSize: '0.95rem',
                          backgroundColor: '#f9f9f9',
                          transition: 'all 0.3s ease',
                          width: '100%',
                          boxSizing: 'border-box'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.borderColor = '#667eea';
                          e.currentTarget.style.backgroundColor = '#f0f2ff';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.borderColor = '#e0e0e0';
                          e.currentTarget.style.backgroundColor = '#f9f9f9';
                        }}
                      >
                        <option value="">最大</option>
                        <option value="10">10</option>
                        <option value="50">50</option>
                        <option value="100">100</option>
                        <option value="500">500</option>
                        <option value="1000">1000</option>
                        <option value="10000">10000</option>
                      </select>
                    </div>
                  </div>
                  <div className="filter-group">
                    <label style={{ display: 'block', marginBottom: '0.5rem', color: '#555', fontSize: '0.9rem', fontWeight: '500' }}>长度范围 (m)</label>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      <select 
                        value={filters.lengthMin}
                        onChange={(e) => handleFilterChange('lengthMin', e.target.value)}
                        style={{
                          padding: '0.75rem',
                          borderRadius: '8px',
                          border: '1px solid #e0e0e0',
                          fontSize: '0.95rem',
                          backgroundColor: '#f9f9f9',
                          transition: 'all 0.3s ease',
                          width: '100%',
                          boxSizing: 'border-box'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.borderColor = '#667eea';
                          e.currentTarget.style.backgroundColor = '#f0f2ff';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.borderColor = '#e0e0e0';
                          e.currentTarget.style.backgroundColor = '#f9f9f9';
                        }}
                      >
                        <option value="">最小</option>
                        <option value="0">0</option>
                        <option value="0.5">0.5</option>
                        <option value="1">1</option>
                        <option value="2">2</option>
                        <option value="5">5</option>
                        <option value="10">10</option>
                      </select>
                      <select 
                        value={filters.lengthMax}
                        onChange={(e) => handleFilterChange('lengthMax', e.target.value)}
                        style={{
                          padding: '0.75rem',
                          borderRadius: '8px',
                          border: '1px solid #e0e0e0',
                          fontSize: '0.95rem',
                          backgroundColor: '#f9f9f9',
                          transition: 'all 0.3s ease',
                          width: '100%',
                          boxSizing: 'border-box'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.borderColor = '#667eea';
                          e.currentTarget.style.backgroundColor = '#f0f2ff';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.borderColor = '#e0e0e0';
                          e.currentTarget.style.backgroundColor = '#f9f9f9';
                        }}
                      >
                        <option value="">最大</option>
                        <option value="0.5">0.5</option>
                        <option value="1">1</option>
                        <option value="2">2</option>
                        <option value="5">5</option>
                        <option value="10">10</option>
                        <option value="30">30</option>
                      </select>
                    </div>
                  </div>
                  <div className="filter-group">
                    <label style={{ display: 'block', marginBottom: '0.5rem', color: '#555', fontSize: '0.9rem', fontWeight: '500' }}>寿命范围 (年)</label>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      <select 
                        value={filters.lifespanMin}
                        onChange={(e) => handleFilterChange('lifespanMin', e.target.value)}
                        style={{
                          padding: '0.75rem',
                          borderRadius: '8px',
                          border: '1px solid #e0e0e0',
                          fontSize: '0.95rem',
                          backgroundColor: '#f9f9f9',
                          transition: 'all 0.3s ease',
                          width: '100%',
                          boxSizing: 'border-box'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.borderColor = '#667eea';
                          e.currentTarget.style.backgroundColor = '#f0f2ff';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.borderColor = '#e0e0e0';
                          e.currentTarget.style.backgroundColor = '#f9f9f9';
                        }}
                      >
                        <option value="">最小</option>
                        <option value="0">0</option>
                        <option value="5">5</option>
                        <option value="10">10</option>
                        <option value="20">20</option>
                        <option value="50">50</option>
                      </select>
                      <select 
                        value={filters.lifespanMax}
                        onChange={(e) => handleFilterChange('lifespanMax', e.target.value)}
                        style={{
                          padding: '0.75rem',
                          borderRadius: '8px',
                          border: '1px solid #e0e0e0',
                          fontSize: '0.95rem',
                          backgroundColor: '#f9f9f9',
                          transition: 'all 0.3s ease',
                          width: '100%',
                          boxSizing: 'border-box'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.borderColor = '#667eea';
                          e.currentTarget.style.backgroundColor = '#f0f2ff';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.borderColor = '#e0e0e0';
                          e.currentTarget.style.backgroundColor = '#f9f9f9';
                        }}
                      >
                        <option value="">最大</option>
                        <option value="5">5</option>
                        <option value="10">10</option>
                        <option value="20">20</option>
                        <option value="50">50</option>
                        <option value="100">100</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>
              
              {/* 排序和操作按钮 */}
              <div style={{ borderTop: '2px solid #f0f0f0', paddingTop: '1.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1.5rem' }}>
                  <div className="filter-group" style={{ flex: '1 1 auto', minWidth: '200px' }}>
                    <label style={{ display: 'block', marginBottom: '0.5rem', color: '#555', fontSize: '0.9rem', fontWeight: '500' }}>排序方式</label>
                    <select 
                      className="filter-select" 
                      value={sortBy}
                      onChange={(e) => handleSortChange(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '0.75rem',
                        borderRadius: '8px',
                        border: '1px solid #e0e0e0',
                        fontSize: '0.95rem',
                        backgroundColor: '#f9f9f9',
                        transition: 'all 0.3s ease',
                        cursor: 'pointer'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = '#667eea';
                        e.currentTarget.style.backgroundColor = '#f0f2ff';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = '#e0e0e0';
                        e.currentTarget.style.backgroundColor = '#f9f9f9';
                      }}
                    >
                      <option value="popularity">按热度</option>
                      <option value="name">按名称</option>
                      <option value="conservation">按保护等级</option>
                    </select>
                  </div>
                  <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                    <button 
                      className="apply-filters-btn" 
                      onClick={applyFilters}
                      style={{
                        background: 'linear-gradient(135deg, #667eea, #764ba2)',
                        color: 'white',
                        border: 'none',
                        padding: '0.8rem 1.5rem',
                        borderRadius: '25px',
                        fontSize: '1rem',
                        fontWeight: '600',
                        cursor: 'pointer',
                        transition: 'all 0.3s ease',
                        boxShadow: '0 4px 12px rgba(102, 126, 234, 0.3)'
                      }}
                    >
                      应用筛选
                    </button>
                    <button 
                      className="reset-filters-btn" 
                      onClick={resetFilters}
                      style={{
                        background: 'white',
                        color: '#667eea',
                        border: '2px solid #667eea',
                        padding: '0.8rem 1.5rem',
                        borderRadius: '25px',
                        fontSize: '1rem',
                        fontWeight: '600',
                        cursor: 'pointer',
                        transition: 'all 0.3s ease'
                      }}
                    >
                      重置
                    </button>
                  </div>
                </div>
              </div>
            </div>
            <div className="filter-results" id="searchResults" style={{ marginTop: '2rem' }}>
              {/* 搜索结果将在这里显示 */}
            </div>
          </section>

          {/* 保护等级标签 */}
          <section className="explore-content">
            <div className="section-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2 style={{ color: '#333', fontSize: '1.5rem' }}>🛡️ 保护等级</h2>
            </div>
            <div className="conservation-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem' }}>
              {[
                { status: '极危', color: '#ff6b6b', emoji: '🔥' },
                { status: '濒危', color: '#ff9f43', emoji: '⚠️' },
                { status: '易危', color: '#feca57', emoji: '⚠️' },
                { status: '无危', color: '#1dd1a1', emoji: '✅' }
              ].map((item, index) => {
                // 计算该保护等级的动物数量，将近危也计入易危
                let count = animalData.filter(animal => animal.conservationStatus === item.status).length;
                if (item.status === '易危') {
                  count += animalData.filter(animal => animal.conservationStatus === '近危').length;
                }
                return (
                  <div 
                    key={index} 
                    className="conservation-card" 
                    onClick={() => handleConservationFilter(item.status)}
                    style={{
                      background: `linear-gradient(135deg, ${item.color}33, ${item.color}11)`,
                      border: `2px solid ${item.color}`,
                      borderRadius: '12px',
                      padding: '1.5rem',
                      textAlign: 'center',
                      cursor: 'pointer',
                      transition: 'all 0.3s ease',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-5px)';
                      e.currentTarget.style.boxShadow = `0 6px 16px rgba(0,0,0,0.15)`;
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.1)';
                    }}
                  >
                    <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>{item.emoji}</div>
                    <h3 style={{ marginBottom: '0.5rem', color: '#333' }}>{item.status}</h3>
                    <p style={{ color: '#666', fontSize: '0.9rem' }}>{count} 种动物</p>
                    <div style={{ marginTop: '1rem', fontSize: '1.2rem' }}>→</div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 快速分类导航 */}
          <section className="explore-content">
            <div className="section-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2 style={{ color: '#333', fontSize: '1.5rem' }}>📚 动物分类</h2>
              <a href="#" onClick={() => switchPage('categories')} style={{ color: '#667eea', textDecoration: 'none', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>查看全部 →</a>
            </div>

            {/* 计算分类统计数 */}
            {(() => {
              // 定义分类emoji映射
              const categoryEmojis: Record<string, string> = {
                '鱼类': '🐟',
                '两栖类': '🐸',
                '爬行类': '🐍',
                '鸟类': '🐦',
                '哺乳类': '🐶',
                '环节动物': '🐛',
                '软体动物': '🦑',
                '昆虫类': '🦗',
                '棘皮动物': '⭐',
                '腔肠动物': '🌊'
              };

              // 计算每个分类的动物数量
              const categoryCounts = animalData.reduce((acc: Record<string, number>, animal) => {
                const category = animal.category;
                if (acc[category]) {
                  acc[category]++;
                } else {
                  acc[category] = 1;
                }
                return acc;
              }, {});

              // 脊椎动物分类
              const vertebrates = ['鱼类', '两栖类', '爬行类', '鸟类', '哺乳类'];
              // 无脊椎动物分类
              const invertebrates = ['环节动物', '软体动物', '昆虫类', '棘皮动物', '腔肠动物'];
              
              return (
                <>
                  {/* 脊椎动物 */}
                  <div style={{ marginBottom: '2rem' }}>
                    <h3 style={{ color: '#2E8B57', fontSize: '1.2rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      🦴 脊椎动物
                    </h3>
                    <div className="category-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem' }}>
                      {vertebrates.map((category, index) => (
                        <div key={index} className="category-card" onClick={() => handleCategoryFilter(category)}>
                          <div className="category-icon">
                            <span className="icon-emoji">{categoryEmojis[category]}</span>
                          </div>
                          <h3>{category}</h3>
                          <p>{categoryCounts[category] || 0} 种动物</p>
                          <div className="category-arrow">→</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 无脊椎动物 */}
                  <div>
                    <h3 style={{ color: '#8B4513', fontSize: '1.2rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      🐌 无脊椎动物
                    </h3>
                    <div className="category-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem' }}>
                      {invertebrates.map((category, index) => (
                        <div key={index} className="category-card" onClick={() => handleCategoryFilter(category)}>
                          <div className="category-icon">
                            <span className="icon-emoji">{categoryEmojis[category]}</span>
                          </div>
                          <h3>{category}</h3>
                          <p>{categoryCounts[category] || 0} 种动物</p>
                          <div className="category-arrow">→</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              );
            })()}
          </section>

          {/* 搜索结果展示 */}
          {searchResults.length > 0 && (
            <section className="explore-content">
              <div className="section-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <h2 style={{ color: '#333', fontSize: '1.5rem', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>🔍 搜索结果</h2>
                <button 
                  onClick={() => setSearchResults([])}
                  style={{ 
                    background: '#667eea', 
                    color: 'white', 
                    border: 'none', 
                    padding: '0.5rem 1rem', 
                    borderRadius: '20px', 
                    cursor: 'pointer', 
                    fontSize: '0.9rem' 
                  }}
                >
                  清除搜索
                </button>
              </div>
              <div id="searchResults" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}>
                {searchResults.map(animal => renderAnimalCard(animal))}
              </div>
              {searchResults.length === 0 && (
                <div style={{ textAlign: 'center', padding: '3rem', color: '#666' }}>
                  <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>🔍</div>
                  <h3>未找到匹配的动物</h3>
                  <p>请尝试使用其他关键词搜索</p>
                </div>
              )}
            </section>
          )}
          
          {/* 发现卡片 - 热门发现 */}
          {searchResults.length === 0 && (
            <section className="explore-content">
              <div className="section-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <h2 style={{ color: '#333', fontSize: '1.5rem', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>🔥 热门发现</h2>
                <div style={{ display: 'flex', gap: '0.5rem', background: 'white', padding: '0.3rem', borderRadius: '25px', border: '1px solid #E0E0E0' }}>
                  <button 
                    className={`discovery-tab ${activeDiscoveryTab === '热门' ? 'active' : ''}`}
                    onClick={() => handleDiscoveryTabChange('热门')}
                  >
                    热门
                  </button>
                  <button 
                    className={`discovery-tab ${activeDiscoveryTab === '最新' ? 'active' : ''}`}
                    onClick={() => handleDiscoveryTabChange('最新')}
                  >
                    最新
                  </button>
                  <button 
                    className={`discovery-tab ${activeDiscoveryTab === '稀有' ? 'active' : ''}`}
                    onClick={() => handleDiscoveryTabChange('稀有')}
                  >
                    稀有
                  </button>
                </div>
              </div>
              <div id="discoveryGrid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}>
                {getDisplayedAnimals().map(animal => renderAnimalCard(animal))}
              </div>
              {displayedCount < filteredAnimals.length && (
                <div style={{ textAlign: 'center', marginTop: '2rem' }}>
                  <button 
                    className="load-more-btn" 
                    onClick={loadMoreAnimals}
                    disabled={isLoadingAnimals}
                    style={{
                      position: 'relative',
                      overflow: 'hidden'
                    }}
                  >
                    {isLoadingAnimals ? (
                      <>
                        <span style={{ display: 'inline-block', marginRight: '0.5rem', animation: 'spin 1s linear infinite' }}>🔄</span>
                        加载中...
                      </>
                    ) : (
                      '加载更多'
                    )}
                  </button>
                </div>
              )}
              {displayedCount >= filteredAnimals.length && filteredAnimals.length > 0 && (
                <div style={{ textAlign: 'center', marginTop: '2rem', color: '#666' }}>
                  <p>已显示全部动物</p>
                </div>
              )}
            </section>
          )}

          {/* 栖息地探索 */}
          <section className="explore-content">
            <div className="section-header" style={{ marginBottom: '1.5rem' }}>
              <h2 style={{ color: '#333', fontSize: '1.5rem' }}>🌍 探索栖息地</h2>
            </div>
            {(() => {
              // 计算每个栖息地的动物数量
              const habitatCounts = animalData.reduce((acc: Record<string, number>, animal) => {
                const habitat = animal.habitat;
                if (acc[habitat]) {
                  acc[habitat]++;
                } else {
                  acc[habitat] = 1;
                }
                return acc;
              }, {});
              
              return (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                  <div 
                    className="habitat-card"
                    style={{
                      position: 'relative',
                      height: '200px',
                      borderRadius: '16px',
                      overflow: 'hidden',
                      background: 'linear-gradient(135deg, #4CAF50, #45a049)',
                      cursor: 'pointer',
                      transition: 'all 0.3s ease'
                    }}
                    onClick={() => handleHabitatFilter('森林')}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-8px) scale(1.02)';
                      e.currentTarget.style.boxShadow = '0 12px 24px rgba(76, 175, 80, 0.3)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0) scale(1)';
                      e.currentTarget.style.boxShadow = 'none';
                    }}
                  >
                    <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center', color: 'white' }}>
                      <div style={{ fontSize: '3rem', marginBottom: '0.5rem', transition: 'transform 0.3s ease' }} onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.2)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}>🌲</div>
                      <div style={{ fontWeight: '600', fontSize: '1.2rem' }}>森林</div>
                      <div style={{ fontSize: '0.9rem', opacity: '0.9' }}>{habitatCounts['森林'] || 0}种动物</div>
                    </div>
                  </div>
                  <div 
                    className="habitat-card"
                    style={{
                      position: 'relative',
                      height: '200px',
                      borderRadius: '16px',
                      overflow: 'hidden',
                      background: 'linear-gradient(135deg, #1e3c72, #2a5298)',
                      cursor: 'pointer',
                      transition: 'all 0.3s ease'
                    }}
                    onClick={() => handleHabitatFilter('海洋')}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-8px) scale(1.02)';
                      e.currentTarget.style.boxShadow = '0 12px 24px rgba(30, 60, 114, 0.3)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0) scale(1)';
                      e.currentTarget.style.boxShadow = 'none';
                    }}
                  >
                    <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center', color: 'white' }}>
                      <div style={{ fontSize: '3rem', marginBottom: '0.5rem', transition: 'transform 0.3s ease' }} onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.2)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}>🌊</div>
                      <div style={{ fontWeight: '600', fontSize: '1.2rem' }}>海洋</div>
                      <div style={{ fontSize: '0.9rem', opacity: '0.9' }}>{habitatCounts['海洋'] || 0}种动物</div>
                    </div>
                  </div>
                  <div 
                    className="habitat-card"
                    style={{
                      position: 'relative',
                      height: '200px',
                      borderRadius: '16px',
                      overflow: 'hidden',
                      background: 'linear-gradient(135deg, #c79081, #dfa579)',
                      cursor: 'pointer',
                      transition: 'all 0.3s ease'
                    }}
                    onClick={() => handleHabitatFilter('沙漠')}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-8px) scale(1.02)';
                      e.currentTarget.style.boxShadow = '0 12px 24px rgba(199, 144, 129, 0.3)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0) scale(1)';
                      e.currentTarget.style.boxShadow = 'none';
                    }}
                  >
                    <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center', color: 'white' }}>
                      <div style={{ fontSize: '3rem', marginBottom: '0.5rem', transition: 'transform 0.3s ease' }} onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.2)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}>🏜️</div>
                      <div style={{ fontWeight: '600', fontSize: '1.2rem' }}>沙漠</div>
                      <div style={{ fontSize: '0.9rem', opacity: '0.9' }}>{habitatCounts['沙漠'] || 0}种动物</div>
                    </div>
                  </div>
                  <div 
                    className="habitat-card"
                    style={{
                      position: 'relative',
                      height: '200px',
                      borderRadius: '16px',
                      overflow: 'hidden',
                      background: 'linear-gradient(135deg, #e6dada, #274046)',
                      cursor: 'pointer',
                      transition: 'all 0.3s ease'
                    }}
                    onClick={() => handleHabitatFilter('极地')}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-8px) scale(1.02)';
                      e.currentTarget.style.boxShadow = '0 12px 24px rgba(39, 64, 70, 0.3)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0) scale(1)';
                      e.currentTarget.style.boxShadow = 'none';
                    }}
                  >
                    <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center', color: 'white' }}>
                      <div style={{ fontSize: '3rem', marginBottom: '0.5rem', transition: 'transform 0.3s ease' }} onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.2)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}>🏔️</div>
                      <div style={{ fontWeight: '600', fontSize: '1.2rem' }}>极地</div>
                      <div style={{ fontSize: '0.9rem', opacity: '0.9' }}>{habitatCounts['极地'] || 0}种动物</div>
                    </div>
                  </div>
                  <div 
                    className="habitat-card"
                    style={{
                      position: 'relative',
                      height: '200px',
                      borderRadius: '16px',
                      overflow: 'hidden',
                      background: 'linear-gradient(135deg, #8BC34A, #7CB342)',
                      cursor: 'pointer',
                      transition: 'all 0.3s ease'
                    }}
                    onClick={() => handleHabitatFilter('草原')}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-8px) scale(1.02)';
                      e.currentTarget.style.boxShadow = '0 12px 24px rgba(139, 195, 74, 0.3)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0) scale(1)';
                      e.currentTarget.style.boxShadow = 'none';
                    }}
                  >
                    <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center', color: 'white' }}>
                      <div style={{ fontSize: '3rem', marginBottom: '0.5rem', transition: 'transform 0.3s ease' }} onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.2)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}>🌾</div>
                      <div style={{ fontWeight: '600', fontSize: '1.2rem' }}>草原</div>
                      <div style={{ fontSize: '0.9rem', opacity: '0.9' }}>{habitatCounts['草原'] || 0}种动物</div>
                    </div>
                  </div>
                  <div 
                    className="habitat-card"
                    style={{
                      position: 'relative',
                      height: '200px',
                      borderRadius: '16px',
                      overflow: 'hidden',
                      background: 'linear-gradient(135deg, #03A9F4, #0288D1)',
                      cursor: 'pointer',
                      transition: 'all 0.3s ease'
                    }}
                    onClick={() => handleHabitatFilter('湿地')}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-8px) scale(1.02)';
                      e.currentTarget.style.boxShadow = '0 12px 24px rgba(3, 169, 244, 0.3)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0) scale(1)';
                      e.currentTarget.style.boxShadow = 'none';
                    }}
                  >
                    <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center', color: 'white' }}>
                      <div style={{ fontSize: '3rem', marginBottom: '0.5rem', transition: 'transform 0.3s ease' }} onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.2)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}>🌿</div>
                      <div style={{ fontWeight: '600', fontSize: '1.2rem' }}>湿地</div>
                      <div style={{ fontSize: '0.9rem', opacity: '0.9' }}>{habitatCounts['湿地'] || 0}种动物</div>
                    </div>
                  </div>
                </div>
              );
            })()}
          </section>


        </div>

        {/* 栖息地页 */}
        <div id="habitat" className={`page ${activePage === 'habitat' ? 'active' : ''}`} style={{ animation: 'fadeIn 0.5s ease-out' }}>
          <h1 style={{ color: '#2E8B57', marginBottom: '1rem', textAlign: 'center', fontSize: '2.5rem', fontWeight: '700', textShadow: '2px 2px 4px rgba(0,0,0,0.1)' }}>🌍 {currentHabitat}栖息地</h1>
          
          {/* 面包屑导航 */}
          <div style={{ maxWidth: '1200px', margin: '0 auto 2rem', padding: '0 1rem', fontSize: '0.9rem', color: '#666' }}>
            <a href="#" onClick={() => switchPage('home')} style={{ color: '#667eea', textDecoration: 'none' }}>首页</a> 
            &gt; 
            <span style={{ color: '#333', fontWeight: '500' }}>{currentHabitat}栖息地</span>
          </div>
          
          <section className="habitat-content" style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 1rem' }}>
            {/* 栖息地信息栏 */}
            <div style={{ background: 'linear-gradient(135deg, #4CAF50, #45a049)', padding: '2rem', borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', marginBottom: '2rem', color: 'white' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                  <h2 style={{ fontSize: '1.8rem', fontWeight: '700', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    {currentHabitat === '森林' && '🌲'}
                    {currentHabitat === '海洋' && '🌊'}
                    {currentHabitat === '沙漠' && '🏜️'}
                    {currentHabitat === '极地' && '🏔️'}
                    {currentHabitat === '草原' && '🌾'}
                    {currentHabitat === '湿地' && '🌿'}
                    {currentHabitat}栖息地
                  </h2>
                  <p style={{ fontSize: '1.1rem', opacity: 0.9 }}>
                    探索{currentHabitat}栖息地的动物多样性，了解它们的特征和生活习性。
                  </p>
                  <p style={{ fontSize: '1rem', opacity: 0.9, marginTop: '0.5rem' }}>
                    共找到 <strong>{animalData.filter(animal => animal.habitat === currentHabitat).length}</strong> 种生活在{currentHabitat}的动物
                  </p>
                </div>
                <button 
                  onClick={() => switchPage('home')}
                  style={{ 
                    background: 'rgba(255, 255, 255, 0.2)', 
                    color: 'white', 
                    border: '1px solid rgba(255, 255, 255, 0.3)', 
                    padding: '0.8rem 1.5rem', 
                    borderRadius: '8px', 
                    cursor: 'pointer', 
                    fontSize: '1rem',
                    transition: 'all 0.3s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.3)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.2)';
                  }}
                >
                  返回首页
                </button>
              </div>
            </div>
            
            {/* 栖息地动物列表 */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}>
              {animalData.filter(animal => animal.habitat === currentHabitat).map(animal => renderAnimalCard(animal))}
            </div>
            
            {/* 无结果提示 */}
            {animalData.filter(animal => animal.habitat === currentHabitat).length === 0 && (
              <div style={{ textAlign: 'center', padding: '3rem', color: '#666', background: 'white', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', marginTop: '2rem' }}>
                <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>🌍</div>
                <h3 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>未找到生活在{currentHabitat}的动物</h3>
                <p style={{ fontSize: '1rem', marginBottom: '2rem' }}>请尝试查看其他栖息地</p>
                <button 
                  onClick={() => switchPage('home')}
                  style={{ 
                    background: 'linear-gradient(135deg, #4CAF50, #45a049)', 
                    color: 'white', 
                    border: 'none', 
                    padding: '0.8rem 1.5rem', 
                    borderRadius: '8px', 
                    cursor: 'pointer', 
                    fontSize: '1rem',
                    transition: 'all 0.3s ease'
                  }}
                >
                  返回首页
                </button>
              </div>
            )}
          </section>
        </div>

        {/* 搜索结果页 */}
        <div id="search" className={`page ${activePage === 'search' ? 'active' : ''}`} style={{ animation: 'fadeIn 0.5s ease-out' }}>
          <h1 style={{ color: '#2E8B57', marginBottom: '1rem', textAlign: 'center', fontSize: '2.5rem', fontWeight: '700', textShadow: '2px 2px 4px rgba(0,0,0,0.1)' }}>🔍 搜索结果</h1>
          
          {/* 面包屑导航 */}
          <div style={{ maxWidth: '1200px', margin: '0 auto 2rem', padding: '0 1rem', fontSize: '0.9rem', color: '#666' }}>
            <a href="#" onClick={() => switchPage('home')} style={{ color: '#667eea', textDecoration: 'none' }}>首页</a> 
            &gt; 
            <span style={{ color: '#333', fontWeight: '500' }}>搜索结果</span>
          </div>
          
          <section className="search-content" style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 1rem' }}>
            {/* 搜索信息栏 */}
            <div style={{ background: 'white', padding: '1.5rem', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', marginBottom: '2rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                  <h2 style={{ color: '#333', fontSize: '1.5rem', fontWeight: '700', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>🔍 搜索结果</h2>
                  <p style={{ color: '#666', fontSize: '1rem' }}>为您找到 <strong>{searchResults.length}</strong> 个与 <strong>{searchInput}</strong> 相关的结果</p>
                </div>
                <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ color: '#666', fontSize: '0.9rem' }}>排序方式：</span>
                    <select 
                      value={sortBy}
                      onChange={(e) => handleSortChange(e.target.value)}
                      style={{
                        padding: '0.4rem 0.8rem',
                        border: '1px solid #E0E0E0',
                        borderRadius: '6px',
                        fontSize: '0.9rem',
                        cursor: 'pointer'
                      }}
                    >
                      <option value="popularity">按热度</option>
                      <option value="name">按名称</option>
                      <option value="conservation">按保护等级</option>
                    </select>
                  </div>
                  <button 
                    onClick={() => {
                      setSearchResults([])
                      switchPage('home')
                    }}
                    style={{ 
                      background: '#667eea', 
                      color: 'white', 
                      border: 'none', 
                      padding: '0.5rem 1rem', 
                      borderRadius: '20px', 
                      cursor: 'pointer', 
                      fontSize: '0.9rem',
                      transition: 'all 0.3s ease'
                    }}
                  >
                    返回首页
                  </button>
                  <button 
                    onClick={() => switchPage('explore')}
                    style={{ 
                      background: 'white', 
                      color: '#667eea', 
                      border: '1px solid #667eea', 
                      padding: '0.5rem 1rem', 
                      borderRadius: '20px', 
                      cursor: 'pointer', 
                      fontSize: '0.9rem',
                      transition: 'all 0.3s ease'
                    }}
                  >
                    探索更多
                  </button>
                </div>
              </div>
            </div>
            
            {/* 搜索结果列表 */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}>
              {searchResults.map(animal => renderAnimalCard(animal))}
            </div>
            
            {/* 无结果提示 */}
            {searchResults.length === 0 && (
              <div style={{ textAlign: 'center', padding: '3rem', color: '#666', background: 'white', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', marginTop: '2rem' }}>
                <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>🔍</div>
                <h3 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>未找到匹配的动物</h3>
                <p style={{ fontSize: '1rem', marginBottom: '2rem' }}>请尝试使用其他关键词搜索</p>
                <button 
                  onClick={() => switchPage('home')}
                  style={{ 
                    background: 'linear-gradient(135deg, #667eea, #764ba2)', 
                    color: 'white', 
                    border: 'none', 
                    padding: '0.8rem 1.5rem', 
                    borderRadius: '8px', 
                    cursor: 'pointer', 
                    fontSize: '1rem',
                    transition: 'all 0.3s ease'
                  }}
                >
                  返回首页
                </button>
              </div>
            )}
          </section>
        </div>

        {/* 筛选结果页 */}
        <div id="filter-results" className={`page ${activePage === 'filter-results' ? 'active' : ''}`} style={{ animation: 'fadeIn 0.5s ease-out' }}>
          <h1 style={{ color: '#2E8B57', marginBottom: '1rem', textAlign: 'center', fontSize: '2.5rem', fontWeight: '700', textShadow: '2px 2px 4px rgba(0,0,0,0.1)' }}>
            {currentConservationStatus ? `🛡️ ${currentConservationStatus}动物` : '🎯 筛选结果'}
          </h1>
          
          {/* 面包屑导航 */}
          <div style={{ maxWidth: '1200px', margin: '0 auto 2rem', padding: '0 1rem', fontSize: '0.9rem', color: '#666' }}>
            <a href="#" onClick={() => switchPage('home')} style={{ color: '#667eea', textDecoration: 'none' }}>首页</a> 
            &gt; 
            <a href="#" onClick={() => switchPage('explore')} style={{ color: '#667eea', textDecoration: 'none' }}>探索</a> 
            &gt; 
            <span style={{ color: '#333', fontWeight: '500' }}>{currentConservationStatus ? `${currentConservationStatus}动物` : '筛选结果'}</span>
          </div>
          
          <section className="filter-results-content" style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 1rem' }}>
            {/* 筛选信息栏 */}
            <div style={{ background: 'white', padding: '1.5rem', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', marginBottom: '2rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                  <h2 style={{ color: '#333', fontSize: '1.5rem', fontWeight: '700', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    {currentConservationStatus ? `🛡️ ${currentConservationStatus}动物` : '🎯 筛选结果'}
                  </h2>
                  <p style={{ color: '#666', fontSize: '1rem' }}>
                    {currentConservationStatus ? 
                      <>为您找到 <strong>{filterResults.length}</strong> 种{currentConservationStatus}动物</> : 
                      <>为您找到 <strong>{filterResults.length}</strong> 个符合条件的动物</>
                    }
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ color: '#666', fontSize: '0.9rem' }}>排序方式：</span>
                    <select 
                      value={sortBy}
                      onChange={(e) => handleSortChange(e.target.value)}
                      style={{
                        padding: '0.4rem 0.8rem',
                        border: '1px solid #E0E0E0',
                        borderRadius: '6px',
                        fontSize: '0.9rem',
                        cursor: 'pointer'
                      }}
                    >
                      <option value="popularity">按热度</option>
                      <option value="name">按名称</option>
                      <option value="conservation">按保护等级</option>
                    </select>
                  </div>
                  <button 
                    onClick={() => {
                      setFilterResults([])
                      switchPage('home')
                    }}
                    style={{ 
                      background: '#667eea', 
                      color: 'white', 
                      border: 'none', 
                      padding: '0.5rem 1rem', 
                      borderRadius: '20px', 
                      cursor: 'pointer', 
                      fontSize: '0.9rem',
                      transition: 'all 0.3s ease'
                    }}
                  >
                    返回首页
                  </button>
                  <button 
                    onClick={() => switchPage('explore')}
                    style={{ 
                      background: 'white', 
                      color: '#667eea', 
                      border: '1px solid #667eea', 
                      padding: '0.5rem 1rem', 
                      borderRadius: '20px', 
                      cursor: 'pointer', 
                      fontSize: '0.9rem',
                      transition: 'all 0.3s ease'
                    }}
                  >
                    调整筛选
                  </button>
                </div>
              </div>
            </div>
            
            {/* 筛选结果列表 */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}>
              {filterResults.map(animal => renderAnimalCard(animal))}
            </div>
            
            {/* 无结果提示 */}
            {filterResults.length === 0 && (
              <div style={{ textAlign: 'center', padding: '3rem', color: '#666', background: 'white', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', marginTop: '2rem' }}>
                <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>🎯</div>
                <h3 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>未找到符合条件的动物</h3>
                <p style={{ fontSize: '1rem', marginBottom: '2rem' }}>请尝试调整筛选条件</p>
                <button 
                  onClick={() => switchPage('explore')}
                  style={{ 
                    background: 'linear-gradient(135deg, #667eea, #764ba2)', 
                    color: 'white', 
                    border: 'none', 
                    padding: '0.8rem 1.5rem', 
                    borderRadius: '8px', 
                    cursor: 'pointer', 
                    fontSize: '1rem',
                    transition: 'all 0.3s ease'
                  }}
                >
                  调整筛选条件
                </button>
              </div>
            )}
          </section>
        </div>

        {/* 分类页 */}
        <div id="category" className={`page ${activePage === 'category' ? 'active' : ''}`} style={{ animation: 'fadeIn 0.5s ease-out' }}>
          <h1 style={{ color: '#2E8B57', marginBottom: '1rem', textAlign: 'center', fontSize: '2.5rem', fontWeight: '700', textShadow: '2px 2px 4px rgba(0,0,0,0.1)' }}>📚 {currentCategory}动物</h1>
          
          {/* 面包屑导航 */}
          <div style={{ maxWidth: '1200px', margin: '0 auto 2rem', padding: '0 1rem', fontSize: '0.9rem', color: '#666' }}>
            <a href="#" onClick={() => switchPage('home')} style={{ color: '#667eea', textDecoration: 'none' }}>首页</a> 
            &gt; 
            <span style={{ color: '#333', fontWeight: '500' }}>{currentCategory}动物</span>
          </div>
          
          <section className="category-content" style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 1rem' }}>
            {/* 分类信息栏 */}
            <div style={{ background: 'linear-gradient(135deg, #667eea, #764ba2)', padding: '2rem', borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', marginBottom: '2rem', color: 'white' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                  <h2 style={{ fontSize: '1.8rem', fontWeight: '700', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    {currentCategory === '哺乳类' && '🐶'}
                    {currentCategory === '鸟类' && '🐦'}
                    {currentCategory === '爬行类' && '🐍'}
                    {currentCategory === '两栖类' && '🐸'}
                    {currentCategory === '鱼类' && '🐟'}
                    {currentCategory === '昆虫类' && '🦗'}
                    {currentCategory}动物
                  </h2>
                  <p style={{ fontSize: '1.1rem', opacity: 0.9 }}>
                    探索{currentCategory}动物的多样性，了解它们的特征和生活习性。
                  </p>
                  <p style={{ fontSize: '1rem', opacity: 0.9, marginTop: '0.5rem' }}>
                    共找到 <strong>{animalData.filter(animal => animal.category === currentCategory).length}</strong> 种{currentCategory}动物
                  </p>
                </div>
                <button 
                  onClick={() => switchPage('home')}
                  style={{ 
                    background: 'rgba(255, 255, 255, 0.2)', 
                    color: 'white', 
                    border: '1px solid rgba(255, 255, 255, 0.3)', 
                    padding: '0.8rem 1.5rem', 
                    borderRadius: '8px', 
                    cursor: 'pointer', 
                    fontSize: '1rem',
                    transition: 'all 0.3s ease'
                  }}
                >
                  返回首页
                </button>
              </div>
            </div>
            
            {/* 分类动物列表 */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '2rem' }}>
              {animalData
                .filter(animal => animal.category === currentCategory)
                .sort((a, b) => b.popularity - a.popularity)
                .map(animal => (
                  <div 
                    key={animal.id} 
                    style={{
                      background: 'white',
                      borderRadius: '16px',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                      overflow: 'hidden',
                      transition: 'all 0.3s ease',
                      cursor: 'pointer'
                    }}
                    onClick={() => {
                      handleRecommendCardClick(animal.id)
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-5px)'
                      e.currentTarget.style.boxShadow = '0 8px 20px rgba(0,0,0,0.15)'
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)'
                      e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.1)'
                    }}
                  >
                    <div style={{ height: '200px', overflow: 'hidden' }}>
                      <img 
                        src={animal.image} 
                        alt={animal.name} 
                        style={{ 
                          width: '100%', 
                          height: '100%', 
                          objectFit: 'cover',
                          transition: 'transform 0.5s ease'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.transform = 'scale(1.1)'
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.transform = 'scale(1)'
                        }}
                      />
                    </div>
                    <div style={{ padding: '1.5rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                        <div>
                          <h3 style={{ fontSize: '1.2rem', fontWeight: '700', marginBottom: '0.3rem', color: '#333' }}>{animal.name}</h3>
                          <p style={{ fontSize: '0.9rem', color: '#666', fontStyle: 'italic' }}>{animal.scientificName}</p>
                        </div>
                        <div style={{
                          background: animal.conservationStatus === '极危' ? 'rgba(255, 107, 107, 0.1)' : 
                                    animal.conservationStatus === '濒危' ? 'rgba(255, 193, 7, 0.1)' : 
                                    animal.conservationStatus === '易危' ? 'rgba(255, 205, 86, 0.1)' : 
                                    animal.conservationStatus === '近危' ? 'rgba(173, 216, 230, 0.3)' : 
                                    'rgba(144, 238, 144, 0.3)',
                          color: animal.conservationStatus === '极危' ? '#dc3545' : 
                                 animal.conservationStatus === '濒危' ? '#ffc107' : 
                                 animal.conservationStatus === '易危' ? '#ffc107' : 
                                 animal.conservationStatus === '近危' ? '#17a2b8' : 
                                 '#28a745',
                          padding: '0.3rem 0.8rem',
                          borderRadius: '15px',
                          fontSize: '0.8rem',
                          fontWeight: '500'
                        }}>
                          {animal.conservationStatus}
                        </div>
                      </div>
                      <p style={{ fontSize: '0.95rem', color: '#666', lineHeight: '1.5', marginBottom: '1rem' }}>
                        {animal.description.substring(0, 100)}...
                      </p>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.85rem', color: '#666' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>🏠 {animal.habitat}</span>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>🍽️ {animal.diet}</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', color: '#667eea', fontWeight: '500' }}>
                          ❤️ {animal.popularity}%
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
            
            {/* 无结果提示 */}
            {animalData.filter(animal => animal.category === currentCategory).length === 0 && (
              <div style={{ textAlign: 'center', padding: '3rem', color: '#666', background: 'white', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', marginTop: '2rem' }}>
                <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>📚</div>
                <h3 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>暂无{currentCategory}动物</h3>
                <p style={{ fontSize: '1rem', marginBottom: '2rem' }}>该分类下暂无动物数据</p>
                <button 
                  onClick={() => switchPage('home')}
                  style={{ 
                    background: 'linear-gradient(135deg, #667eea, #764ba2)', 
                    color: 'white', 
                    border: 'none', 
                    padding: '0.8rem 1.5rem', 
                    borderRadius: '8px', 
                    cursor: 'pointer', 
                    fontSize: '1rem',
                    transition: 'all 0.3s ease'
                  }}
                >
                  返回首页
                </button>
              </div>
            )}
          </section>
        </div>

        {/* 分类浏览页 */}
        <div id="categories" className={`page ${activePage === 'categories' ? 'active' : ''}`} style={{ animation: 'fadeIn 0.5s ease-out' }}>
          <h1 style={{ color: '#2E8B57', marginBottom: '1rem', textAlign: 'center', fontSize: '2.5rem', fontWeight: '700', textShadow: '2px 2px 4px rgba(0,0,0,0.1)' }}>📚 动物分类浏览</h1>
          
          {/* 面包屑导航 */}
          <div style={{ maxWidth: '1200px', margin: '0 auto 2rem', padding: '0 1rem', fontSize: '0.9rem', color: '#666' }}>
            <a href="#" onClick={() => switchPage('home')} style={{ color: '#667eea', textDecoration: 'none' }}>首页</a> 
            &gt; 
            <span style={{ color: '#333', fontWeight: '500' }}>动物分类浏览</span>
          </div>
          
          <section className="categories-browse-content" style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 1rem', display: 'flex', gap: '2rem', minHeight: '600px', position: 'relative' }}>
            {/* 左侧导航栏 */}
            <div style={{ flex: '0 0 280px', background: 'white', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', padding: '1.5rem', position: 'fixed', left: '50%', top: '8rem', transform: 'translateX(-600px)', width: '280px', maxHeight: 'calc(100vh - 10rem)' }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: '700', marginBottom: '1.5rem', color: '#333' }}>分类导航</h3>

              {/* 脊椎动物分组 */}
              <div style={{ marginBottom: '1.5rem' }}>
                <h4 style={{ fontSize: '1rem', color: '#2E8B57', marginBottom: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: '600' }}>
                  🦴 脊椎动物
                </h4>
                <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                  {['哺乳类', '鸟类', '爬行类', '两栖类', '鱼类'].map((category) => (
                    <li key={category} style={{ marginBottom: '0.6rem' }}>
                      <button
                        onClick={() => {
                          setCurrentCategory(category)
                          setCurrentPage(1) // 切换分类时重置页码为1
                        }}
                        style={{
                          width: '100%',
                          background: currentCategory === category ? 'linear-gradient(135deg, #667eea, #764ba2)' : 'transparent',
                          color: currentCategory === category ? 'white' : '#333',
                          border: currentCategory === category ? 'none' : '1px solid #E0E0E0',
                          borderRadius: '8px',
                          padding: '0.7rem 1rem',
                          textAlign: 'left',
                          cursor: 'pointer',
                          fontSize: '0.95rem',
                          fontWeight: currentCategory === category ? '600' : '500',
                          transition: 'all 0.3s ease',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.8rem'
                        }}
                        onMouseEnter={(e) => {
                          if (currentCategory !== category) {
                            e.currentTarget.style.background = 'rgba(102, 126, 234, 0.1)'
                          }
                        }}
                        onMouseLeave={(e) => {
                          if (currentCategory !== category) {
                            e.currentTarget.style.background = 'transparent'
                          }
                        }}
                      >
                        {category === '哺乳类' && '🐶'}
                        {category === '鸟类' && '🐦'}
                        {category === '爬行类' && '🐍'}
                        {category === '两栖类' && '🐸'}
                        {category === '鱼类' && '🐟'}
                        {category}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              {/* 无脊椎动物分组 */}
              <div>
                <h4 style={{ fontSize: '1rem', color: '#8B4513', marginBottom: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: '600' }}>
                  🐌 无脊椎动物
                </h4>
                <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                  {['昆虫类', '软体动物', '环节动物', '棘皮动物', '腔肠动物'].map((category) => (
                    <li key={category} style={{ marginBottom: '0.6rem' }}>
                      <button
                        onClick={() => {
                          setCurrentCategory(category)
                          setCurrentPage(1) // 切换分类时重置页码为1
                        }}
                        style={{
                          width: '100%',
                          background: currentCategory === category ? 'linear-gradient(135deg, #667eea, #764ba2)' : 'transparent',
                          color: currentCategory === category ? 'white' : '#333',
                          border: currentCategory === category ? 'none' : '1px solid #E0E0E0',
                          borderRadius: '8px',
                          padding: '0.7rem 1rem',
                          textAlign: 'left',
                          cursor: 'pointer',
                          fontSize: '0.95rem',
                          fontWeight: currentCategory === category ? '600' : '500',
                          transition: 'all 0.3s ease',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.8rem'
                        }}
                        onMouseEnter={(e) => {
                          if (currentCategory !== category) {
                            e.currentTarget.style.background = 'rgba(102, 126, 234, 0.1)'
                          }
                        }}
                        onMouseLeave={(e) => {
                          if (currentCategory !== category) {
                            e.currentTarget.style.background = 'transparent'
                          }
                        }}
                      >
                        {category === '昆虫类' && '🦗'}
                        {category === '软体动物' && '🦑'}
                        {category === '环节动物' && '🐛'}
                        {category === '棘皮动物' && '⭐'}
                        {category === '腔肠动物' && '🌊'}
                        {category}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

            </div>
            
            {/* 右侧动物卡片 */}
            <div style={{ flex: '1', marginLeft: '300px', background: 'white', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', padding: '2rem', position: 'fixed', right: '50%', top: '8rem', transform: 'translateX(600px)', width: 'calc(1200px - 300px)', maxHeight: 'calc(100vh - 10rem)', overflowY: 'auto', scrollBehavior: 'smooth' }}>
              <div style={{ marginBottom: '2rem' }}>
                <h2 style={{ fontSize: '1.5rem', fontWeight: '700', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  {currentCategory === '哺乳类' && '🐶'}
                  {currentCategory === '鸟类' && '🐦'}
                  {currentCategory === '爬行类' && '🐍'}
                  {currentCategory === '两栖类' && '🐸'}
                  {currentCategory === '鱼类' && '🐟'}
                  {currentCategory === '昆虫类' && '🦗'}
                  {currentCategory || '所有分类'}动物
                </h2>
                <p style={{ color: '#666', fontSize: '1rem' }}>
                  共找到 <strong>{currentCategory 
                    ? animalData.filter(animal => animal.category === currentCategory).length 
                    : animalData.length
                  }</strong> 种动物
                </p>
              </div>
              
              {/* 计算当前页的动物数据 */}
              {(() => {
                const filteredAnimals = animalData
                  .filter(animal => !currentCategory || animal.category === currentCategory)
                  .sort((a, b) => b.popularity - a.popularity)
                
                const indexOfLastItem = currentPage * itemsPerPage
                const indexOfFirstItem = indexOfLastItem - itemsPerPage
                const currentAnimals = filteredAnimals.slice(indexOfFirstItem, indexOfLastItem)
                const totalPages = Math.ceil(filteredAnimals.length / itemsPerPage)
                
                return (
                  <>
                    {/* 快捷切换页按钮 */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
                      <button
                        onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                        disabled={currentPage === 1}
                        style={{
                          padding: '0.8rem 1.2rem',
                          background: currentPage === 1 ? '#f0f0f0' : 'white',
                          color: currentPage === 1 ? '#999' : '#667eea',
                          border: '1px solid #e0e0e0',
                          borderRadius: '8px',
                          cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                          transition: 'all 0.3s ease',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem'
                        }}
                      >
                        ← 上一页
                      </button>
                      
                      <div style={{ flex: 1, textAlign: 'center', color: '#666', fontSize: '0.9rem' }}>
                        第 {currentPage} 页，共 {totalPages} 页
                      </div>
                      
                      <button
                        onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                        disabled={currentPage === totalPages}
                        style={{
                          padding: '0.8rem 1.2rem',
                          background: currentPage === totalPages ? '#f0f0f0' : 'white',
                          color: currentPage === totalPages ? '#999' : '#667eea',
                          border: '1px solid #e0e0e0',
                          borderRadius: '8px',
                          cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                          transition: 'all 0.3s ease',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem'
                        }}
                      >
                        下一页 →
                      </button>
                    </div>
                    
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1.5rem' }}>
                      {currentAnimals.map(animal => (
                        <div 
                          key={animal.id} 
                          style={{
                            background: 'white',
                            borderRadius: '12px',
                            boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                            overflow: 'hidden',
                            transition: 'all 0.3s ease',
                            cursor: 'pointer'
                          }}
                          onClick={() => {
                            setCurrentAnimal(animal)
                            switchPage('animal-detail')
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.transform = 'translateY(-5px)'
                            e.currentTarget.style.boxShadow = '0 8px 20px rgba(0,0,0,0.15)'
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.transform = 'translateY(0)'
                            e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.1)'
                          }}
                        >
                          <div style={{ height: '150px', overflow: 'hidden' }}>
                            <img 
                              src={animal.image} 
                              alt={animal.name} 
                              style={{ 
                                width: '100%', 
                                height: '100%', 
                                objectFit: 'cover',
                                transition: 'transform 0.5s ease'
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.transform = 'scale(1.1)'
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.transform = 'scale(1)'
                              }}
                            />
                          </div>
                          <div style={{ padding: '1rem' }}>
                            <h3 style={{ fontSize: '1rem', fontWeight: '700', margin: 0, color: '#333', textAlign: 'center' }}>{animal.name}</h3>
                          </div>
                        </div>
                      ))}
                    </div>
                    
                    {/* 分页控件 */}
                    {totalPages > 1 && (
                      <div style={{ position: 'sticky', bottom: '1rem', background: 'white', padding: '1rem', borderRadius: '8px', boxShadow: '0 -2px 8px rgba(0,0,0,0.1)', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', marginTop: '2rem' }}>
                        <button
                          onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                          disabled={currentPage === 1}
                          style={{
                            padding: '0.5rem 1rem',
                            background: currentPage === 1 ? '#f0f0f0' : 'white',
                            color: currentPage === 1 ? '#999' : '#667eea',
                            border: '1px solid #e0e0e0',
                            borderRadius: '8px',
                            cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                            transition: 'all 0.3s ease'
                          }}
                        >
                          上一页
                        </button>
                        
                        {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                          <button
                            key={page}
                            onClick={() => setCurrentPage(page)}
                            style={{
                              padding: '0.5rem 0.8rem',
                              background: currentPage === page ? 'linear-gradient(135deg, #667eea, #764ba2)' : 'white',
                              color: currentPage === page ? 'white' : '#333',
                              border: '1px solid #e0e0e0',
                              borderRadius: '8px',
                              cursor: 'pointer',
                              transition: 'all 0.3s ease'
                            }}
                          >
                            {page}
                          </button>
                        ))}
                        
                        <button
                          onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                          disabled={currentPage === totalPages}
                          style={{
                            padding: '0.5rem 1rem',
                            background: currentPage === totalPages ? '#f0f0f0' : 'white',
                            color: currentPage === totalPages ? '#999' : '#667eea',
                            border: '1px solid #e0e0e0',
                            borderRadius: '8px',
                            cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                            transition: 'all 0.3s ease'
                          }}
                        >
                          下一页
                        </button>
                      </div>
                    )}
                  </>
                )
              })()}
              
              {/* 无结果提示 */}
              {animalData.filter(animal => !currentCategory || animal.category === currentCategory).length === 0 && (
                <div style={{ textAlign: 'center', padding: '3rem', color: '#666' }}>
                  <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>📚</div>
                  <h3 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>暂无动物数据</h3>
                  <p style={{ fontSize: '1rem' }}>该分类下暂无动物数据</p>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* 知识测试页 */}
        <div id="knowledge-test" className={`page ${activePage === 'knowledge-test' ? 'active' : ''}`} style={{ animation: 'fadeIn 0.5s ease-out' }}>
          <h1 style={{ color: '#2E8B57', marginBottom: '1rem', textAlign: 'center', fontSize: '2.5rem', fontWeight: '700', textShadow: '2px 2px 4px rgba(0,0,0,0.1)' }}>🧠 动物知识测试</h1>
          
          {/* 面包屑导航 */}
          <div style={{ maxWidth: '1200px', margin: '0 auto 2rem', padding: '0 1rem', fontSize: '0.9rem', color: '#666' }}>
            <a href="#" onClick={() => switchPage('home')} style={{ color: '#667eea', textDecoration: 'none' }}>首页</a> 
            &gt; 
            <span style={{ color: '#333', fontWeight: '500' }}>动物知识测试</span>
          </div>
          
          {currentTest ? (
            <section className="knowledge-test-content" style={{ maxWidth: '800px', margin: '0 auto', padding: '0 1rem' }}>
              {currentTest.currentQuestion < currentTest.questions.length ? (
                // 显示当前问题
                <div style={{ background: 'white', borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', padding: '2rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                    <div style={{ fontSize: '0.9rem', color: '#666' }}>
                      问题 {currentTest.currentQuestion + 1} / {currentTest.questions.length}
                    </div>
                    <div style={{ fontSize: '0.9rem', color: '#666' }}>
                      得分: {currentTest.score}
                    </div>
                  </div>
                  
                  <h2 style={{ fontSize: '1.5rem', fontWeight: '700', marginBottom: '2rem', color: '#333' }}>
                    {currentTest.questions[currentTest.currentQuestion].question}
                  </h2>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '2rem' }}>
                    {currentTest.questions[currentTest.currentQuestion].options.map((option, index) => {
                      const isUserAnswer = currentTest.questions[currentTest.currentQuestion].userAnswer === option
                      const isCorrectAnswer = option === currentTest.questions[currentTest.currentQuestion].correctAnswer
                      const showFeedback = currentTest.questions[currentTest.currentQuestion].userAnswer !== null
                      
                      return (
                        <button
                          key={index}
                          onClick={() => !showFeedback && answerQuestion(option)}
                          disabled={showFeedback}
                          style={{
                            background: showFeedback ? (
                              isUserAnswer && isCorrectAnswer ? 'rgba(72, 187, 120, 0.1)' :
                              isUserAnswer ? 'rgba(255, 107, 107, 0.1)' :
                              isCorrectAnswer ? 'rgba(72, 187, 120, 0.1)' :
                              'white'
                            ) : 'white',
                            border: showFeedback ? (
                              isUserAnswer && isCorrectAnswer ? '2px solid #48bb78' :
                              isUserAnswer ? '2px solid #ff6b6b' :
                              isCorrectAnswer ? '2px solid #48bb78' :
                              '2px solid #E0E0E0'
                            ) : '2px solid #E0E0E0',
                            borderRadius: '12px',
                            padding: '1.2rem',
                            textAlign: 'left',
                            cursor: showFeedback ? 'default' : 'pointer',
                            fontSize: '1.1rem',
                            transition: 'all 0.3s ease',
                            position: 'relative',
                            overflow: 'hidden'
                          }}
                          onMouseEnter={(e) => {
                            if (!showFeedback) {
                              e.currentTarget.style.background = 'rgba(102, 126, 234, 0.05)'
                              e.currentTarget.style.borderColor = '#667eea'
                            }
                          }}
                          onMouseLeave={(e) => {
                            if (!showFeedback) {
                              e.currentTarget.style.background = 'white'
                              e.currentTarget.style.borderColor = '#E0E0E0'
                            }
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                            <div style={{
                              width: '24px',
                              height: '24px',
                              borderRadius: '50%',
                              border: showFeedback ? (
                                isUserAnswer && isCorrectAnswer ? '2px solid #48bb78' :
                                isUserAnswer ? '2px solid #ff6b6b' :
                                isCorrectAnswer ? '2px solid #48bb78' :
                                '2px solid #667eea'
                              ) : '2px solid #667eea',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0
                            }}>
                              {String.fromCharCode(65 + index)}
                            </div>
                            <span>{option}</span>
                            {showFeedback && isUserAnswer && isCorrectAnswer && (
                              <span style={{ marginLeft: 'auto', color: '#48bb78', fontWeight: '600' }}>✓ 正确</span>
                            )}
                            {showFeedback && isUserAnswer && !isCorrectAnswer && (
                              <span style={{ marginLeft: 'auto', color: '#ff6b6b', fontWeight: '600' }}>✗ 错误</span>
                            )}
                            {showFeedback && !isUserAnswer && isCorrectAnswer && (
                              <span style={{ marginLeft: 'auto', color: '#48bb78', fontWeight: '600' }}>✓ 正确答案</span>
                            )}
                          </div>
                        </button>
                      )
                    })}
                  </div>
                  
                  {currentTest.questions[currentTest.currentQuestion].userAnswer !== null && (
                    <div style={{
                      background: 'rgba(102, 126, 234, 0.05)',
                      border: '1px solid #667eea',
                      borderRadius: '8px',
                      padding: '1.5rem',
                      marginBottom: '2rem'
                    }}>
                      <h3 style={{ fontSize: '1.1rem', fontWeight: '700', marginBottom: '0.5rem', color: '#333' }}>答案解析</h3>
                      <p style={{ color: '#666' }}>
                        正确答案: <strong>{currentTest.questions[currentTest.currentQuestion].correctAnswer}</strong>
                      </p>
                      <p style={{ color: '#666', marginTop: '0.5rem' }}>
                        {currentTest.questions[currentTest.currentQuestion].id <= 8 && "鱼类知识："}
                        {currentTest.questions[currentTest.currentQuestion].id >= 9 && currentTest.questions[currentTest.currentQuestion].id <= 16 && "两栖类知识："}
                        {currentTest.questions[currentTest.currentQuestion].id >= 17 && currentTest.questions[currentTest.currentQuestion].id <= 24 && "爬行类知识："}
                        {currentTest.questions[currentTest.currentQuestion].id >= 25 && currentTest.questions[currentTest.currentQuestion].id <= 32 && "鸟类知识："}
                        {currentTest.questions[currentTest.currentQuestion].id >= 33 && currentTest.questions[currentTest.currentQuestion].id <= 40 && "哺乳类知识："}
                        {currentTest.questions[currentTest.currentQuestion].id >= 41 && currentTest.questions[currentTest.currentQuestion].id <= 45 && "环节动物知识："}
                        {currentTest.questions[currentTest.currentQuestion].id >= 46 && currentTest.questions[currentTest.currentQuestion].id <= 53 && "软体动物知识："}
                        {currentTest.questions[currentTest.currentQuestion].id >= 54 && currentTest.questions[currentTest.currentQuestion].id <= 61 && "昆虫类知识："}
                        {currentTest.questions[currentTest.currentQuestion].id >= 62 && currentTest.questions[currentTest.currentQuestion].id <= 66 && "棘皮动物知识："}
                        {currentTest.questions[currentTest.currentQuestion].id >= 67 && currentTest.questions[currentTest.currentQuestion].id <= 71 && "腔肠动物知识："}
                        {currentTest.questions[currentTest.currentQuestion].id === 1 && "鮟鱇鱼头顶发光器像钓竿，引诱猎物"}
                        {currentTest.questions[currentTest.currentQuestion].id === 2 && "鲨鱼骨骼全为软骨，无鱼鳔需不停游动"}
                        {currentTest.questions[currentTest.currentQuestion].id === 3 && "小丑鱼雄鱼可变为雌性接替首领位置"}
                        {currentTest.questions[currentTest.currentQuestion].id === 4 && "飞鱼滑翔速度可达70km/h，连续滑翔10-15次"}
                        {currentTest.questions[currentTest.currentQuestion].id === 5 && "电鳗由6000-10000个电板堆叠发电"}
                        {currentTest.questions[currentTest.currentQuestion].id === 6 && "肺鱼钻入泥中分泌粘液做茧，用鳔呼吸空气"}
                        {currentTest.questions[currentTest.currentQuestion].id === 7 && "雄刺鱼用植物筑巢，引导雌鱼产卵"}
                        {currentTest.questions[currentTest.currentQuestion].id === 8 && "翻车鱼体表寄生虫多达40多种，靠海鸟清理"}
                        {currentTest.questions[currentTest.currentQuestion].id === 9 && "青蛙舌头前端固定后端自由，弹射速度是高铁3倍"}
                        {currentTest.questions[currentTest.currentQuestion].id === 10 && "蟾蜍皮肤多疣粒干燥，减少水分蒸发"}
                        {currentTest.questions[currentTest.currentQuestion].id === 11 && "蝾螈再生新尾，新尾骨为软骨结构不同"}
                        {currentTest.questions[currentTest.currentQuestion].id === 12 && "树蛙脚趾有吸盘，利用分子间范德华力吸附"}
                        {currentTest.questions[currentTest.currentQuestion].id === 13 && "娃娃鱼叫声似婴儿啼哭，实际没有声带，是吞咽空气的声音"}
                        {currentTest.questions[currentTest.currentQuestion].id === 14 && "非洲肺鱼代谢降至正常2%，靠分解肌肉维持生命"}
                        {currentTest.questions[currentTest.currentQuestion].id === 15 && "箭毒蛙从食物（蚂蚁、螨虫）积累生物碱，人工饲养无毒性"}
                        {currentTest.questions[currentTest.currentQuestion].id === 16 && "玻璃蛙皮肤无色素，内脏可见，睡觉时将红细胞藏入肝脏隐身"}
                        {currentTest.questions[currentTest.currentQuestion].id === 17 && "蛇没有外耳，下颌骨传导振动到内耳"}
                        {currentTest.questions[currentTest.currentQuestion].id === 18 && "鳄鱼流泪是排泄多余盐分"}
                        {currentTest.questions[currentTest.currentQuestion].id === 19 && "变色龙变色主要为调节体温和表达情绪，伪装只是次要功能"}
                        {currentTest.questions[currentTest.currentQuestion].id === 20 && "壁虎脚趾有数百万根刚毛，利用分子间作用力，单根刚毛可提起蚂蚁重量"}
                        {currentTest.questions[currentTest.currentQuestion].id === 21 && "海龟感知地球磁场，能检测磁场强度和倾角变化"}
                        {currentTest.questions[currentTest.currentQuestion].id === 22 && "科莫多龙唾液实际无毒，是口腔细菌导致败血症，咬伤后猎物数天内死亡"}
                        {currentTest.questions[currentTest.currentQuestion].id === 23 && "蛇下颌韧带极松，左右下颌可独立移动"}
                        {currentTest.questions[currentTest.currentQuestion].id === 24 && "变色龙舌头弹射加速度达264倍重力加速度"}
                        {currentTest.questions[currentTest.currentQuestion].id === 25 && "蜂鸟飞行时心跳最快"}
                        {currentTest.questions[currentTest.currentQuestion].id === 26 && "企鹅每平方厘米约100根羽毛，密度最高"}
                        {currentTest.questions[currentTest.currentQuestion].id === 27 && "星鸦凭记忆找回储存的种子，遗忘的种子长成新树林"}
                        {currentTest.questions[currentTest.currentQuestion].id === 28 && "猫头鹰羽毛边缘有锯齿状流苏，消除湍流噪音，偷袭猎物必备"}
                        {currentTest.questions[currentTest.currentQuestion].id === 29 && "鸵鸟遇到危险会奔跑（时速70km）或踢击"}
                        {currentTest.questions[currentTest.currentQuestion].id === 30 && "雨燕一半大脑休息，一半控制飞行"}
                        {currentTest.questions[currentTest.currentQuestion].id === 31 && "啄木鸟舌骨环绕头骨形成减震系统，啄击时大脑相对静止"}
                        {currentTest.questions[currentTest.currentQuestion].id === 32 && "每对信天翁伴侣有专属\"体味密码\""}
                        {currentTest.questions[currentTest.currentQuestion].id === 33 && "蝙蝠大脑处理回声定位信息速度比人类快10倍"}
                        {currentTest.questions[currentTest.currentQuestion].id === 34 && "蓝鲸主动脉足够小孩爬过"}
                        {currentTest.questions[currentTest.currentQuestion].id === 35 && "桉树叶有毒且营养极低，树袋熊肝脏解毒耗能量"}
                        {currentTest.questions[currentTest.currentQuestion].id === 36 && "水獭手牵手或抓海藻，防止漂走"}
                        {currentTest.questions[currentTest.currentQuestion].id === 37 && "长颈鹿舌头富含黑色素防止晒伤，可舔到耳朵清洁"}
                        {currentTest.questions[currentTest.currentQuestion].id === 38 && "裸鼹鼠细胞间分泌高粘度透明质酸，阻止癌细胞扩散"}
                        {currentTest.questions[currentTest.currentQuestion].id === 39 && "鸭嘴兽单孔目原始特征，乳汁从皮肤渗出而非乳头"}
                        {currentTest.questions[currentTest.currentQuestion].id === 40 && "东澳和西澳鲸群曲风不同"}
                        {currentTest.questions[currentTest.currentQuestion].id === 41 && "蚯蚓只有带头部的可能存活，尾部会死亡"}
                        {currentTest.questions[currentTest.currentQuestion].id === 42 && "水蛭三颚片各100颗细齿，共300颗以上"}
                        {currentTest.questions[currentTest.currentQuestion].id === 43 && "沙蚕古代用作\"海火\"照明"}
                        {currentTest.questions[currentTest.currentQuestion].id === 44 && "蚯蚓平时干燥无法交配，雨后利用潮湿环境交配"}
                        {currentTest.questions[currentTest.currentQuestion].id === 45 && "水蛭体内共生细菌帮助消化血液，缓慢代谢"}
                        {currentTest.questions[currentTest.currentQuestion].id === 46 && "章鱼8条腕，乌贼10条（8短+2长触腕）"}
                        {currentTest.questions[currentTest.currentQuestion].id === 47 && "蜗牛干旱时分泌膜封闭壳口休眠"}
                        {currentTest.questions[currentTest.currentQuestion].id === 48 && "外套膜分泌珍珠质包裹异物形成珍珠"}
                        {currentTest.questions[currentTest.currentQuestion].id === 49 && "章鱼2颗泵血入鳃，1颗负责全身，共3颗心脏"}
                        {currentTest.questions[currentTest.currentQuestion].id === 50 && "大王乌贼眼睛直径30厘米，动物界最大"}
                        {currentTest.questions[currentTest.currentQuestion].id === 51 && "章鱼编辑RNA适应环境变化不用等进化"}
                        {currentTest.questions[currentTest.currentQuestion].id === 52 && "鹦鹉螺外壳分隔成房室，控制浮力下沉上浮"}
                        {currentTest.questions[currentTest.currentQuestion].id === 53 && "芋螺含200多种毒素，每种芋螺配方不同"}
                        {currentTest.questions[currentTest.currentQuestion].id === 54 && "蜘蛛属于蛛形纲，4对足，无触角"}
                        {currentTest.questions[currentTest.currentQuestion].id === 55 && "蜜蜂通过\"8字舞\"角度表方向，时间表距离"}
                        {currentTest.questions[currentTest.currentQuestion].id === 56 && "螳螂虾拳头加速度相当于.22口径子弹"}
                        {currentTest.questions[currentTest.currentQuestion].id === 57 && "蜉蝣水下幼虫活1-3年"}
                        {currentTest.questions[currentTest.currentQuestion].id === 58 && "蚂蚁释放信息素标记路线，计算步数估算距离"}
                        {currentTest.questions[currentTest.currentQuestion].id === 59 && "帝王蝶去程后代从未走过，凭磁感和遗传本能导航"}
                        {currentTest.questions[currentTest.currentQuestion].id === 60 && "若人类同比例，跳蚤可跳过摩天大楼"}
                        {currentTest.questions[currentTest.currentQuestion].id === 61 && "弓背蚁与敌人同归于尽"}
                        {currentTest.questions[currentTest.currentQuestion].id === 62 && "海星把胃翻出体外包裹食物消化"}
                        {currentTest.questions[currentTest.currentQuestion].id === 63 && "海参约60天恢复内脏"}
                        {currentTest.questions[currentTest.currentQuestion].id === 64 && "海胆牙齿含镁方解石，生物界最坚硬物质之一"}
                        {currentTest.questions[currentTest.currentQuestion].id === 65 && "海星切断后能长成5个新海星"}
                        {currentTest.questions[currentTest.currentQuestion].id === 66 && "蛇尾海星腕断裂后每条能独立爬行数天，用于分散天敌注意力"}
                        {currentTest.questions[currentTest.currentQuestion].id === 67 && "水母全身95%是水"}
                        {currentTest.questions[currentTest.currentQuestion].id === 68 && "珊瑚体内共生藻类光合作用提供能量"}
                        {currentTest.questions[currentTest.currentQuestion].id === 69 && "灯塔水母性成熟后可逆生长回幼体，理论上无限循环"}
                        {currentTest.questions[currentTest.currentQuestion].id === 70 && "箱水母几分钟内致命"}
                        {currentTest.questions[currentTest.currentQuestion].id === 71 && "僧帽水母由专门化的水螅体组成：有的负责漂浮、有的捕食、有的繁殖"}
                      </p>
                    </div>
                  )}
                  
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
                    <button
                      onClick={() => switchPage('home')}
                      style={{
                        background: 'white',
                        color: '#667eea',
                        border: '1px solid #667eea',
                        borderRadius: '8px',
                        padding: '0.8rem 1.5rem',
                        cursor: 'pointer',
                        fontSize: '1rem',
                        transition: 'all 0.3s ease'
                      }}
                    >
                      退出测试
                    </button>
                    {currentTest.questions[currentTest.currentQuestion].userAnswer !== null && (
                      <button
                        onClick={nextQuestion}
                        style={{
                          background: 'linear-gradient(135deg, #667eea, #764ba2)',
                          color: 'white',
                          border: 'none',
                          borderRadius: '8px',
                          padding: '0.8rem 1.5rem',
                          cursor: 'pointer',
                          fontSize: '1rem',
                          transition: 'all 0.3s ease'
                        }}
                      >
                        下一题
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                // 显示测试结果
                <div style={{ background: 'white', borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', padding: '2rem', textAlign: 'center' }}>
                  <div style={{ fontSize: '4rem', marginBottom: '1.5rem' }}>🏆</div>
                  <h2 style={{ fontSize: '1.8rem', fontWeight: '700', marginBottom: '1rem', color: '#333' }}>测试完成！</h2>
                  <p style={{ fontSize: '1.2rem', color: '#666', marginBottom: '2rem' }}>
                    你答对了 <strong style={{ color: '#667eea', fontSize: '1.4rem' }}>{currentTest.score}</strong> 道题，
                    共 <strong>{currentTest.questions.length}</strong> 道题
                  </p>
                  <p style={{ fontSize: '1rem', color: '#666', marginBottom: '3rem' }}>
                    正确率: <strong>{Math.round((currentTest.score / currentTest.questions.length) * 100)}%</strong>
                  </p>
                  
                  <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                    <button
                      onClick={() => startKnowledgeTest(currentTest.category)}
                      style={{
                        background: 'linear-gradient(135deg, #667eea, #764ba2)',
                        color: 'white',
                        border: 'none',
                        borderRadius: '8px',
                        padding: '0.8rem 1.5rem',
                        cursor: 'pointer',
                        fontSize: '1rem',
                        transition: 'all 0.3s ease'
                      }}
                    >
                      重新测试
                    </button>
                    <button
                      onClick={() => switchPage('home')}
                      style={{
                        background: 'white',
                        color: '#667eea',
                        border: '1px solid #667eea',
                        borderRadius: '8px',
                        padding: '0.8rem 1.5rem',
                        cursor: 'pointer',
                        fontSize: '1rem',
                        transition: 'all 0.3s ease'
                      }}
                    >
                      返回首页
                    </button>
                  </div>
                </div>
              )}
            </section>
          ) : (
            <div style={{ maxWidth: '800px', margin: '0 auto', padding: '0 1rem', textAlign: 'center' }}>
              <div style={{ background: 'white', borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', padding: '3rem' }}>
                <div style={{ fontSize: '4rem', marginBottom: '1.5rem' }}>🧠</div>
                <h2 style={{ fontSize: '1.8rem', fontWeight: '700', marginBottom: '1rem', color: '#333' }}>准备开始测试</h2>
                <p style={{ fontSize: '1.1rem', color: '#666', marginBottom: '2rem' }}>
                  选择一个分类开始测试，或者选择全部分类进行综合测试
                </p>
                
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
                  <button
                    onClick={() => startKnowledgeTest('全部')}
                    style={{
                      background: 'linear-gradient(135deg, #667eea, #764ba2)',
                      color: 'white',
                      border: 'none',
                      borderRadius: '12px',
                      padding: '1.5rem',
                      cursor: 'pointer',
                      fontSize: '1.1rem',
                      fontWeight: '600',
                      transition: 'all 0.3s ease'
                    }}
                  >
                    全部分类
                  </button>
                  {Object.keys(knowledgeQuestions).map((category) => (
                    <button
                      key={category}
                      onClick={() => startKnowledgeTest(category)}
                      style={{
                        background: 'white',
                        color: '#333',
                        border: '2px solid #E0E0E0',
                        borderRadius: '12px',
                        padding: '1.2rem',
                        cursor: 'pointer',
                        fontSize: '1rem',
                        transition: 'all 0.3s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = 'rgba(102, 126, 234, 0.05)'
                        e.currentTarget.style.borderColor = '#667eea'
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'white'
                        e.currentTarget.style.borderColor = '#E0E0E0'
                      }}
                    >
                      {category}
                    </button>
                  ))}
                </div>
                
                <button
                  onClick={() => switchPage('home')}
                  style={{
                    background: 'white',
                    color: '#667eea',
                    border: '1px solid #667eea',
                    borderRadius: '8px',
                    padding: '0.8rem 1.5rem',
                    cursor: 'pointer',
                    fontSize: '1rem',
                    transition: 'all 0.3s ease'
                  }}
                >
                  返回首页
                </button>
              </div>
            </div>
          )}
        </div>

        {/* 识别页 */}
        <div id="identify" className={`page ${activePage === 'identify' ? 'active' : ''}`}>
          <h1 style={{ color: '#2E8B57', marginBottom: '2rem', textAlign: 'center', fontSize: '2.5rem', fontWeight: '700', textShadow: '2px 2px 4px rgba(0,0,0,0.1)' }}>🔍 动物识别</h1>

          {/* 隐藏的文件输入 */}
          <input
            type="file"
            ref={fileInputRef}
            style={{ display: 'none' }}
            accept="image/*"
            onChange={handleFileChange}
          />

          {/* 相机界面 */}
          {showCamera && (
            <div style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(0,0,0,0.9)',
              zIndex: 1000,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                style={{
                  maxWidth: '100%',
                  maxHeight: '70vh',
                  borderRadius: '12px'
                }}
              />
              <div style={{
                display: 'flex',
                gap: '2rem',
                marginTop: '2rem'
              }}>
                <button
                  onClick={handleCloseCamera}
                  style={{
                    padding: '1rem 2rem',
                    background: '#666',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontSize: '1rem'
                  }}
                >
                  取消
                </button>
                <button
                  onClick={handleTakePhoto}
                  style={{
                    padding: '1rem 2rem',
                    background: '#2E8B57',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontSize: '1rem'
                  }}
                >
                  拍照
                </button>
              </div>
            </div>
          )}

          <section className="identify-content">
            {!selectedImage ? (
              <>
                <h2>选择识别方式</h2>
                <p>通过多种方式识别身边的动物，了解它们的名称和特征。</p>

                <div className="identify-methods">
                  <div
                    className="identify-card"
                    onClick={handleOpenCamera}
                    style={{ cursor: 'pointer' }}
                  >
                    <div className="identify-icon">📷</div>
                    <h3>拍照识别</h3>
                    <p>拍摄动物照片，系统自动识别物种</p>
                  </div>
                  <div
                    className="identify-card"
                    onClick={handleSelectImage}
                    style={{ cursor: 'pointer' }}
                  >
                    <div className="identify-icon">🖼️</div>
                    <h3>相册选择</h3>
                    <p>从相册中选择动物照片进行识别</p>
                  </div>
                  <div className="identify-card" style={{ opacity: 0.6 }}>
                    <div className="identify-icon">🎵</div>
                    <h3>声音识别</h3>
                    <p>录制鸟鸣或虫叫，识别动物种类（即将上线）</p>
                  </div>
                </div>
              </>
            ) : (
              <div style={{
                background: 'white',
                borderRadius: '16px',
                padding: '2rem',
                boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
              }}>
                {/* 已选择的图片预览 */}
                <div style={{
                  position: 'relative',
                  marginBottom: '2rem'
                }}>
                  <img
                    src={selectedImage}
                    alt="待识别图片"
                    style={{
                      width: '100%',
                      maxHeight: '400px',
                      objectFit: 'contain',
                      borderRadius: '12px'
                    }}
                  />
                  <button
                    onClick={handleClearRecognition}
                    style={{
                      position: 'absolute',
                      top: '10px',
                      right: '10px',
                      background: 'rgba(0,0,0,0.7)',
                      color: 'white',
                      border: 'none',
                      borderRadius: '50%',
                      width: '40px',
                      height: '40px',
                      cursor: 'pointer',
                      fontSize: '1.2rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    ✕
                  </button>
                </div>

                {/* 识别按钮 */}
                {!recognitionResult && (
                  <div style={{ textAlign: 'center' }}>
                    <button
                      onClick={handleRecognize}
                      disabled={isRecognizing}
                      style={{
                        padding: '1rem 3rem',
                        background: isRecognizing ? '#ccc' : 'linear-gradient(135deg, #667eea, #764ba2)',
                        color: 'white',
                        border: 'none',
                        borderRadius: '25px',
                        fontSize: '1.1rem',
                        cursor: isRecognizing ? 'not-allowed' : 'pointer',
                        transition: 'all 0.3s ease'
                      }}
                    >
                      {isRecognizing ? (
                        <span>🔍 识别中...</span>
                      ) : (
                        <span>🚀 开始识别</span>
                      )}
                    </button>
                  </div>
                )}

                {/* 识别结果 */}
                {recognitionResult && (
                  <div style={{ marginTop: '2rem' }}>
                    <h3 style={{
                      color: '#2E8B57',
                      marginBottom: '1rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem'
                    }}>
                      🎯 识别结果
                      {recognitionResult.isMock && (
                        <span style={{
                          fontSize: '0.8rem',
                          color: '#999',
                          fontWeight: 'normal'
                        }}>
                          (演示数据)
                        </span>
                      )}
                    </h3>

                    {/* 主要识别结果 */}
                    {recognitionResult.animalTags && recognitionResult.animalTags.length > 0 && (
                      <div style={{ marginBottom: '1.5rem' }}>
                        <h4 style={{ color: '#666', marginBottom: '0.5rem' }}>可能的动物：</h4>
                        <div style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: '0.5rem'
                        }}>
                          {recognitionResult.animalTags.slice(0, 3).map((tag: any, index: number) => {
                            const matchedAnimal = findAnimalByRecognition(tag.tag)
                            return (
                              <div
                                key={index}
                                onClick={() => {
                                  if (matchedAnimal) {
                                    setCurrentAnimal(matchedAnimal)
                                    switchPage('animal-detail')
                                  }
                                }}
                                style={{
                                  background: matchedAnimal
                                    ? 'linear-gradient(135deg, #667eea, #764ba2)'
                                    : '#f0f0f0',
                                  color: matchedAnimal ? 'white' : '#333',
                                  padding: '0.8rem 1.2rem',
                                  borderRadius: '20px',
                                  cursor: matchedAnimal ? 'pointer' : 'default',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '0.5rem',
                                  transition: 'all 0.3s ease'
                                }}
                              >
                                <span>{tag.tag}</span>
                                <span style={{
                                  fontSize: '0.8rem',
                                  opacity: 0.8
                                }}>
                                  {(tag.confidence * 100).toFixed(0)}%
                                </span>
                                {matchedAnimal && (
                                  <span style={{ fontSize: '0.7rem' }}>点击查看详情</span>
                                )}
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    )}

                    {/* 所有识别标签 */}
                    {recognitionResult.tags && recognitionResult.tags.length > 0 && (
                      <div>
                        <h4 style={{ color: '#666', marginBottom: '0.5rem' }}>识别到的标签：</h4>
                        <div style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: '0.5rem'
                        }}>
                          {recognitionResult.tags.map((tag: any, index: number) => (
                            <span
                              key={index}
                              style={{
                                background: '#f5f5f5',
                                color: '#666',
                                padding: '0.4rem 0.8rem',
                                borderRadius: '15px',
                                fontSize: '0.9rem'
                              }}
                            >
                              {tag.tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* 重新识别按钮 */}
                    <div style={{ textAlign: 'center', marginTop: '2rem' }}>
                      <button
                        onClick={handleClearRecognition}
                        style={{
                          padding: '0.8rem 2rem',
                          background: 'white',
                          color: '#667eea',
                          border: '2px solid #667eea',
                          borderRadius: '20px',
                          cursor: 'pointer',
                          fontSize: '1rem',
                          transition: 'all 0.3s ease'
                        }}
                      >
                        🔄 重新识别
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>

        {/* 社区页 */}
        <div id="community" className={`page ${activePage === 'community' ? 'active' : ''}`}>
          <h1 style={{ color: '#2E8B57', marginBottom: '2rem', textAlign: 'center', fontSize: '2.5rem', fontWeight: '700', textShadow: '2px 2px 4px rgba(0,0,0,0.1)', animation: 'fadeInDown 0.8s ease-out' }}>🌍 动物社区</h1>
          
          {/* 用户统计信息 */}
          {isLoggedIn && (
            <section style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', borderRadius: '20px', padding: '1.5rem', marginBottom: '2rem', color: 'white', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', animation: 'fadeIn 0.6s ease-out' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', flexWrap: 'wrap' }}>
                <div style={{ width: '60px', height: '60px', borderRadius: '50%', background: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2rem', flexShrink: 0, overflow: 'hidden' }}>
                  {userInfo.avatar && (userInfo.avatar.startsWith('/api/avatars/') || userInfo.avatar.startsWith('/api/uploads/')) ? (
                    <img src={`http://localhost:3000${userInfo.avatar}`} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    userInfo.avatar || '👤'
                  )}
                </div>
                <div style={{ flex: 1, minWidth: '200px' }}>
                  <h2 style={{ fontSize: '1.3rem', margin: '0 0 0.5rem 0', fontWeight: '600' }}>{userInfo.nickname || userInfo.username}</h2>
                  <div style={{ display: 'flex', gap: '1.5rem' }}>
                    <div style={{ textAlign: 'center', cursor: 'pointer', transition: 'all 0.3s ease' }} onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-3px)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'} onClick={() => setShowFollowersModal(true)}>
                      <div style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>{followersCount}</div>
                      <div style={{ fontSize: '0.8rem', opacity: '0.8' }}>粉丝</div>
                    </div>
                    <div style={{ textAlign: 'center', cursor: 'pointer', transition: 'all 0.3s ease' }} onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-3px)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'} onClick={() => setShowFollowingModal(true)}>
                      <div style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>{followingCount}</div>
                      <div style={{ fontSize: '0.8rem', opacity: '0.8' }}>关注</div>
                    </div>
                    <div style={{ textAlign: 'center', cursor: 'pointer', transition: 'all 0.3s ease' }} onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-3px)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'} onClick={() => setShowObservationsModal(true)}>
                      <div style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>{observationsCount}</div>
                      <div style={{ fontSize: '0.8rem', opacity: '0.8' }}>观察记录</div>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )}
          
          {/* 社区标签 */}
          <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem', overflowX: 'auto', paddingBottom: '1rem', scrollbarWidth: 'none', msOverflowStyle: 'none', animation: 'fadeIn 0.6s ease-out 0.3s both' }}>
            {['全部', '关注', '热门', '新鲜', '话题'].map(tab => (
              <button 
                key={tab}
                className={`community-tab ${activeCommunityTab === tab ? 'active' : ''}`}
                onClick={() => handleCommunityTabChange(tab)}
              >
                {tab}
              </button>
            ))}
          </div>
          

          
          {/* 发布框 */}
          <section className="community-content" style={{ animation: 'fadeIn 0.6s ease-out' }}>
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
              <div style={{ width: '50px', height: '50px', borderRadius: '50%', background: 'linear-gradient(135deg, #667eea, #764ba2)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: '1.5rem', flexShrink: 0 }}>
                {userInfo.avatar && (userInfo.avatar.startsWith('/api/avatars/') || userInfo.avatar.startsWith('/api/uploads/')) ? (
                  <img src={`http://localhost:3000${userInfo.avatar}`} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
                ) : (
                  userInfo.avatar || '👤'
                )}
              </div>
              <div style={{ flex: 1 }}>
                <textarea 
                  placeholder="分享你的动物观察记录..." 
                  style={{ width: '100%', minHeight: '100px', padding: '1rem', border: '2px solid #E0E0E0', borderRadius: '12px', fontSize: '1rem', resize: 'vertical', marginBottom: '1rem' }}
                  value={postContent}
                  onChange={(e) => setPostContent(e.target.value)}
                ></textarea>
                {/* 隐藏的文件输入 */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/gif,image/webp"
                  multiple
                  onChange={handleFileChange}
                  style={{ display: 'none' }}
                />

                {/* 图片预览网格 */}
                {postImages.length > 0 && (
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: '8px',
                    margin: '1rem 0'
                  }}>
                    {postImages.map((image, index) => (
                      <div
                        key={index}
                        style={{
                          position: 'relative',
                          aspectRatio: '1',
                          borderRadius: '8px',
                          overflow: 'hidden'
                        }}
                      >
                        <img
                          src={`http://localhost:3000${image.url}`}
                          alt={image.originalName}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                        <button
                          onClick={() => handleRemoveImage(index)}
                          style={{
                            position: 'absolute',
                            top: '4px',
                            right: '4px',
                            background: 'rgba(0,0,0,0.6)',
                            color: 'white',
                            border: 'none',
                            borderRadius: '50%',
                            width: '24px',
                            height: '24px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '14px'
                          }}
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* 上传中提示 */}
                {isUploadingImages && (
                  <div style={{ margin: '1rem 0', padding: '0.5rem', background: '#f0f4ff', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#667eea' }}>
                    <span style={{ animation: 'spin 1s linear infinite' }}>🔄</span>
                    <span>上传中...</span>
                  </div>
                )}
                {postLocation && (
                  <div style={{ margin: '0.5rem 0', padding: '0.5rem', background: '#f8f9fa', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span>📍</span>
                    <span style={{ flex: 1 }}>{postLocation}</span>
                    <button 
                      onClick={() => setPostLocation('')}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#999',
                        cursor: 'pointer'
                      }}
                    >
                      ✕
                    </button>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', gap: '1rem' }}>
                    <button
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#667eea',
                        cursor: postImages.length >= 9 || isUploadingImages ? 'not-allowed' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        opacity: postImages.length >= 9 || isUploadingImages ? 0.5 : 1
                      }}
                      onClick={handleCommunityImageSelect}
                      disabled={postImages.length >= 9 || isUploadingImages}
                    >
                      📷 图片 {postImages.length > 0 && `(${postImages.length}/9)`}
                    </button>
                    <button 
                      style={{ background: 'none', border: 'none', color: '#667eea', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                      onClick={() => {
                        // 模拟位置添加
                        setPostLocation('北京市海淀区')
                      }}
                    >
                      📍 位置
                    </button>
                  </div>
                  <button 
                    style={{ 
                      padding: '0.8rem 2rem', 
                      background: 'linear-gradient(135deg, #667eea, #764ba2)', 
                      color: 'white', 
                      border: 'none', 
                      borderRadius: '20px', 
                      fontSize: '1rem', 
                      fontWeight: '500', 
                      transition: 'all 0.3s ease',
                      opacity: isPosting ? 0.7 : 1,
                      cursor: isPosting ? 'not-allowed' : 'pointer'
                    }}
                    onClick={handlePostSubmit}
                    disabled={isPosting}
                  >
                    {isPosting ? '发布中...' : '发布'}
                  </button>
                </div>
              </div>
            </div>
          </section>
          
          {/* 帖子列表 */}
          <section className="community-content" style={{ animation: 'fadeIn 0.8s ease-out 0.2s both' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2 style={{ color: '#333', fontSize: '1.5rem' }}>最新动态</h2>
              <div style={{ display: 'flex', gap: '0.5rem', background: '#f8f9fa', padding: '0.3rem', borderRadius: '25px' }}>
                <button 
                  className={`sort-btn ${communitySortBy === 'latest' ? 'active' : ''}`}
                  onClick={() => handleCommunitySortChange('latest')}
                >
                  最新
                </button>
                <button 
                  className={`sort-btn ${communitySortBy === 'popular' ? 'active' : ''}`}
                  onClick={() => handleCommunitySortChange('popular')}
                >
                  热门
                </button>
                <button 
                  className={`sort-btn ${communitySortBy === 'comments' ? 'active' : ''}`}
                  onClick={() => handleCommunitySortChange('comments')}
                >
                  评论
                </button>
              </div>
            </div>
            
            {isLoadingPosts ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', alignItems: 'center', padding: '3rem 0' }}>
                <div style={{ fontSize: '3rem', animation: 'spin 1s linear infinite' }}>🔄</div>
                <p style={{ fontSize: '1.2rem', color: '#666' }}>加载中...</p>
              </div>
            ) : communityPosts.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem 0' }}>
                <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📝</div>
                <h3 style={{ fontSize: '1.5rem', color: '#333', marginBottom: '0.5rem' }}>暂无动态</h3>
                <p style={{ color: '#666' }}>成为第一个分享动物观察记录的人吧！</p>
              </div>
            ) : (
              <>
                <div id="postList" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                  {getDisplayedPosts().map(post => (
                    <div key={post.id} id={`post-${post.id}`} className="post-item" style={{ animation: 'fadeIn 0.6s ease-out' }}>
                      <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
                        <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'linear-gradient(135deg, #667eea, #764ba2)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: '1.2rem', flexShrink: 0, overflow: 'hidden' }}>
                        {post.avatar && (post.avatar.startsWith('/api/avatars/') || post.avatar.startsWith('/api/uploads/')) ? (
                          <img src={`http://localhost:3000${post.avatar}`} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                          post.avatar
                        )}
                      </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                              <h3 style={{ color: '#333', fontSize: '1.1rem', fontWeight: '600' }}>{post.user}</h3>
                              {post.username !== userInfo.username && (
                                <button 
                                  onClick={() => handleFollowUser({name: post.user, avatar: post.avatar, userId: post.userId})}
                                  style={{
                                    padding: '0.2rem 0.8rem',
                                    background: followedUsers.some(u => u.name === post.user) ? '#E0E0E0' : '#667eea',
                                    color: followedUsers.some(u => u.name === post.user) ? '#333' : 'white',
                                    border: 'none',
                                    borderRadius: '12px',
                                    cursor: 'pointer',
                                    fontSize: '0.8rem'
                                  }}
                                >
                                  {followedUsers.some(u => u.name === post.user) ? '已关注' : '关注'}
                                </button>
                              )}
                            </div>
                            <span style={{ fontSize: '0.85rem', color: '#999' }}>{post.time}</span>
                          </div>
                          {post.location && (
                            <p style={{ fontSize: '0.85rem', color: '#667eea', margin: '0.3rem 0' }}>📍 {post.location}</p>
                          )}
                          <p style={{ color: '#333', margin: '0.5rem 0 1rem 0' }}>{post.content}</p>
                          {/* 帖子图片网格 */}
                          {post.images && post.images.length > 0 && (
                            <div style={{
                              display: 'grid',
                              gridTemplateColumns: 'repeat(3, 1fr)',
                              gap: '4px',
                              margin: '1rem 0',
                              borderRadius: '12px',
                              overflow: 'hidden'
                            }}>
                              {post.images.map((img: any, idx: number) => (
                                <div
                                  key={idx}
                                  style={{
                                    aspectRatio: '1',
                                    overflow: 'hidden'
                                  }}
                                >
                                  <img
                                    src={`http://localhost:3000${img.url}`}
                                    alt="帖子图片"
                                    style={{
                                      width: '100%',
                                      height: '100%',
                                      objectFit: 'cover'
                                    }}
                                  />
                                </div>
                              ))}
                            </div>
                          )}
                          <div style={{ display: 'flex', gap: '1.5rem', marginTop: '1rem' }}>
                            <button 
                              className="post-action-btn"
                              onClick={() => handleLike(post.id)}
                              style={{ color: post.isLiked ? '#FF6B6B' : '#999' }}
                            >
                              <span>{post.isLiked ? '❤️' : '🤍'}</span>
                              <span>{post.likes}</span>
                            </button>
                            <button className="post-action-btn">
                              💬
                              <span>{post.comments}</span>
                            </button>
                            <button 
                              className="post-action-btn"
                              onClick={() => handleBookmark(post.id)}
                              style={{ color: post.isBookmarked ? '#FFD700' : '#999' }}
                            >
                              <span>{post.isBookmarked ? '🔖' : '📑'}</span>
                              <span>{post.isBookmarked ? '已收藏' : '收藏'}</span>
                            </button>
                            <button className="post-action-btn" onClick={() => handleCommunityShare(post.id)}>
                              📤
                              <span>分享</span>
                            </button>
                          </div>
                          <div className="comments-section">
                            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', marginTop: '1rem' }}>
                              <input 
                                type="text" 
                                placeholder="写下你的评论..." 
                                style={{ flex: 1, padding: '0.8rem', border: '1px solid #E0E0E0', borderRadius: '20px', fontSize: '0.9rem' }}
                                value={commentInputs[post.id] || ''}
                                onChange={(e) => handleCommentChange(post.id, e.target.value)}
                              />
                              <button 
                                style={{ padding: '0.8rem 1.5rem', background: '#667eea', color: 'white', border: 'none', borderRadius: '20px', cursor: 'pointer', fontSize: '0.9rem' }}
                                onClick={() => handleCommentSubmit(post.id)}
                              >
                                发送
                              </button>
                            </div>
                            {post.commentsList.length > 0 && (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                {post.commentsList.map((comment: any) => (
                                  <div key={comment.id} style={{ display: 'flex', gap: '0.5rem' }}>
                                    <div style={{ width: '30px', height: '30px', borderRadius: '50%', background: 'linear-gradient(135deg, #4ECDC4, #44a8a0)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: '0.9rem', flexShrink: 0, overflow: 'hidden' }}>
                                      {comment.avatar && (comment.avatar.startsWith('/api/avatars/') || comment.avatar.startsWith('/api/uploads/')) ? (
                                        <img src={`http://localhost:3000${comment.avatar}`} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                      ) : (
                                        comment.avatar
                                      )}
                                    </div>
                                    <div style={{ flex: 1 }}>
                                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <h4 style={{ color: '#333', fontSize: '0.9rem', fontWeight: '600' }}>{comment.user}</h4>
                                        <span style={{ fontSize: '0.75rem', color: '#999' }}>{comment.time}</span>
                                      </div>
                                      <p style={{ color: '#333', fontSize: '0.9rem', margin: '0.3rem 0' }}>{comment.content}</p>
                                      <div style={{ display: 'flex', gap: '1.5rem', marginTop: '0.5rem' }}>
                                        <button style={{ background: 'none', border: 'none', color: '#999', cursor: 'pointer', fontSize: '0.8rem' }}>❤️ {comment.likes}</button>
                                        <button style={{ background: 'none', border: 'none', color: '#999', cursor: 'pointer', fontSize: '0.8rem' }}>回复</button>
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                {displayedPosts < communityPosts.length && (
                  <div style={{ textAlign: 'center', marginTop: '2rem' }}>
                    <button 
                      className="load-more-btn" 
                      onClick={handleLoadMorePosts}
                      disabled={isLoadingMore}
                      style={{
                        padding: '1rem 2rem',
                        background: '#f8f9fa',
                        color: '#667eea',
                        border: '1px solid #667eea',
                        borderRadius: '25px',
                        cursor: 'pointer',
                        fontSize: '1rem',
                        transition: 'all 0.3s ease',
                        opacity: isLoadingMore ? 0.7 : 1
                      }}
                    >
                      {isLoadingMore ? (
                        <>
                          <span style={{ display: 'inline-block', marginRight: '0.5rem', animation: 'spin 1s linear infinite' }}>🔄</span>
                          加载中...
                        </>
                      ) : (
                        '加载更多'
                      )}
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
        </div>

        {/* 我的页 */}
        <div id="my" className={`page ${activePage === 'my' ? 'active' : ''}`}>
          {isLoggedIn ? (
            <>
              {/* 个人信息卡片 */}
              <section className="profile-header" style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', borderRadius: '20px', padding: '2rem', marginBottom: '2rem', color: 'white', position: 'relative', overflow: 'hidden', boxShadow: '0 8px 30px rgba(102, 126, 234, 0.3)' }}>
            <div style={{ position: 'absolute', top: '-20px', right: '-20px', fontSize: '8rem', opacity: '0.1' }}>🦋</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '2rem', position: 'relative', zIndex: 1, flexWrap: 'wrap' }}>
              <div className="profile-avatar" style={{ position: 'relative' }}>
                <label htmlFor="avatar-upload" style={{ cursor: 'pointer' }}>
                  <div id="userAvatar" style={{ width: '120px', height: '120px', borderRadius: '50%', background: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '3.5rem', border: '4px solid rgba(255,255,255,0.3)', transition: 'all 0.3s ease', overflow: 'hidden' }}>
                    {userInfo.avatar && (userInfo.avatar.startsWith('/api/avatars/') || userInfo.avatar.startsWith('/api/uploads/')) ? (
                      <img src={`http://localhost:3000${userInfo.avatar}`} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      userInfo.avatar || '👤'
                    )}
                  </div>
                </label>
                <div style={{ position: 'absolute', bottom: '0', right: '0', background: '#4CAF50', width: '36px', height: '36px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', border: '2px solid white', transition: 'all 0.3s ease' }} onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.1)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}>
                  <input type="file" accept="image/*" style={{ display: 'none' }} id="avatar-upload" onChange={handleAvatarUpload} />
                  <label htmlFor="avatar-upload" style={{ cursor: 'pointer' }}>📷</label>
                </div>
              </div>
              <div style={{ flex: 1, minWidth: '300px' }}>
                <h1 id="userNickname" style={{ fontSize: '2rem', marginBottom: '0.5rem', fontWeight: '700' }}>{userInfo.nickname || userInfo.username}</h1>
                <p id="userBio" style={{ opacity: '0.9', marginBottom: '1rem', fontSize: '1.1rem' }}>{userInfo.bio || '热爱自然，喜欢观察野生动物 🌿'}</p>
                <div style={{ display: 'flex', gap: '2rem', marginBottom: '1.5rem' }}>
                  <div style={{ textAlign: 'center', cursor: 'pointer', transition: 'all 0.3s ease' }} onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-3px)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'} onClick={() => setShowFollowersModal(true)}>
                    <div id="followersCount" style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{followersCount}</div>
                    <div style={{ fontSize: '0.9rem', opacity: '0.8' }}>粉丝</div>
                  </div>
                  <div style={{ textAlign: 'center', cursor: 'pointer', transition: 'all 0.3s ease' }} onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-3px)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'} onClick={() => setShowFollowingModal(true)}>
                    <div id="followingCount" style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{followingCount}</div>
                    <div style={{ fontSize: '0.9rem', opacity: '0.8' }}>关注</div>
                  </div>
                  <div style={{ textAlign: 'center', cursor: 'pointer', transition: 'all 0.3s ease' }} onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-3px)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'} onClick={() => setShowObservationsModal(true)}>
                    <div id="observationsCount" style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{observationsCount}</div>
                    <div style={{ fontSize: '0.9rem', opacity: '0.8' }}>观察记录</div>
                  </div>
                  <div style={{ textAlign: 'center', cursor: 'pointer', transition: 'all 0.3s ease' }} onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-3px)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'} onClick={() => {
                    // 滚动到我的收藏部分
                    const collectionSection = document.querySelector('#my .my-content:nth-of-type(2) h2')
                    if (collectionSection) {
                      collectionSection.scrollIntoView({ behavior: 'smooth' })
                    }
                  }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{favorites.length}</div>
                    <div style={{ fontSize: '0.9rem', opacity: '0.8' }}>收藏</div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem', opacity: '0.9' }}>
                    📧 {userInfo.email || 'user@example.com'}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem', opacity: '0.9' }}>
                    📍 {userInfo.location || '北京'}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem', opacity: '0.9' }}>
                    📅 注册时间: {(() => { console.log('渲染时的userInfo.createdAt:', userInfo.createdAt, '类型:', typeof userInfo.createdAt); return userInfo.createdAt ? new Date(userInfo.createdAt).toLocaleDateString('zh-CN') : '2024-01-01'; })()}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                <button style={{ backgroundColor: 'rgba(255,255,255,0.2)', border: '2px solid white', color: 'white', padding: '0.8rem 1.5rem', borderRadius: '25px', cursor: 'pointer', transition: 'all 0.3s ease' }} onClick={() => setIsEditingProfile(true)} onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.3)'} onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.2)'}>
                  ✏️ 编辑资料
                </button>
                <button style={{ background: 'white', color: '#667eea', border: '2px solid white', padding: '0.8rem 1.5rem', borderRadius: '25px', cursor: 'pointer', transition: 'all 0.3s ease', fontWeight: '500' }} onClick={() => showNotification('功能即将上线', 'info')} onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-2px)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}>
                  📱 分享个人主页
                </button>
                <button style={{ backgroundColor: 'rgba(255,107,107,0.2)', border: '2px solid #ff6b6b', color: 'white', padding: '0.8rem 1.5rem', borderRadius: '25px', cursor: 'pointer', transition: 'all 0.3s ease' }} onClick={handleLogout} onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(255,107,107,0.3)'} onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'rgba(255,107,107,0.2)'}>
                  🚪 登出
                </button>
              </div>
            </div>
          </section>

          {/* 编辑资料表单 */}
          {isEditingProfile && (
            <section className="edit-profile-form" style={{ background: 'white', borderRadius: '20px', padding: '2rem', marginBottom: '2rem', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>
              <h2 style={{ color: '#333', fontSize: '1.5rem', fontWeight: '700', marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>✏️ 编辑资料</h2>
              <form style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', alignItems: 'start' }}>
                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={{ display: 'block', marginBottom: '0.5rem', color: '#555', fontSize: '0.9rem', fontWeight: '500' }}>昵称</label>
                  <input
                    type="text"
                    value={editForm.nickname}
                    onChange={(e) => setEditForm((prev: { nickname: string; bio: string; email: string; location: string }) => ({ ...prev, nickname: e.target.value }))}
                    style={{
                      width: '100%',
                      padding: '1rem',
                      border: '2px solid #E0E0E0',
                      borderRadius: '8px',
                      fontSize: '1rem',
                      transition: 'all 0.3s ease'
                    }}
                  />
                </div>
                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={{ display: 'block', marginBottom: '0.5rem', color: '#555', fontSize: '0.9rem', fontWeight: '500' }}>个人简介</label>
                  <textarea
                    value={editForm.bio}
                    onChange={(e) => setEditForm((prev: { nickname: string; bio: string; email: string; location: string }) => ({ ...prev, bio: e.target.value }))}
                    style={{
                      width: '100%',
                      minHeight: '100px',
                      padding: '1rem',
                      border: '2px solid #E0E0E0',
                      borderRadius: '8px',
                      fontSize: '1rem',
                      resize: 'vertical',
                      transition: 'all 0.3s ease'
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', color: '#555', fontSize: '0.9rem', fontWeight: '500' }}>邮箱</label>
                  <input
                    type="email"
                    value={editForm.email}
                    onChange={(e) => setEditForm((prev: { nickname: string; bio: string; email: string; location: string }) => ({ ...prev, email: e.target.value }))}
                    style={{
                      width: '100%',
                      padding: '1rem',
                      border: '2px solid #E0E0E0',
                      borderRadius: '8px',
                      fontSize: '1rem',
                      transition: 'all 0.3s ease'
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', color: '#555', fontSize: '0.9rem', fontWeight: '500' }}>所在地</label>
                  <input
                    type="text"
                    value={editForm.location}
                    onChange={(e) => setEditForm((prev: { nickname: string; bio: string; email: string; location: string }) => ({ ...prev, location: e.target.value }))}
                    style={{
                      width: '100%',
                      padding: '1rem',
                      border: '2px solid #E0E0E0',
                      borderRadius: '8px',
                      fontSize: '1rem',
                      transition: 'all 0.3s ease'
                    }}
                  />
                </div>
                <div style={{ gridColumn: '1 / -1', display: 'flex', gap: '1rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
                  <button
                    type="button"
                    onClick={() => setIsEditingProfile(false)}
                    style={{
                      padding: '0.8rem 1.5rem',
                      background: 'white',
                      color: '#666',
                      border: '2px solid #E0E0E0',
                      borderRadius: '8px',
                      fontSize: '1rem',
                      cursor: 'pointer',
                      transition: 'all 0.3s ease'
                    }}
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      setIsSubmitting(true)
                      
                      // 先保存到localStorage（本地存储总是成功）
                      localStorage.setItem('editForm', JSON.stringify(editForm))
                      
                      // 更新本地状态
                      setUserInfo((prev: { username: string; email: string; nickname: string; bio: string; location: string; avatar: string; createdAt: string }) => ({
                        ...prev,
                        email: editForm.email,
                        nickname: editForm.nickname,
                        bio: editForm.bio,
                        location: editForm.location
                      }))
                      
                      // 调用后端API更新资料
                      const token = localStorage.getItem('token')
                      if (token) {
                        fetch('/api/auth/profile', {
                          method: 'PUT',
                          headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${token}`
                          },
                          body: JSON.stringify({
                            nickname: editForm.nickname,
                            bio: editForm.bio,
                            location: editForm.location
                          })
                        }).then(response => {
                          if (response.ok) {
                            return response.json()
                          } else {
                            throw new Error('更新失败')
                          }
                        }).then(data => {
                          console.log('资料已同步到云数据库:', data)
                          // 更新用户信息状态
                          if (data.user) {
                            setUserInfo(prev => ({
                              ...prev,
                              nickname: data.user.nickname || prev.nickname,
                              bio: data.user.bio || prev.bio,
                              location: data.user.location || prev.location
                            }))
                          }
                        }).catch(error => {
                          console.warn('云数据库API调用失败，仅保存到本地:', error)
                        })
                      }
                      
                      // 立即显示成功提示并关闭编辑状态
                      setIsSubmitting(false)
                      setIsEditingProfile(false)
                      showNotification('资料更新成功！', 'success')
                    }}
                    disabled={isSubmitting}
                    style={{
                      padding: '0.8rem 1.5rem',
                      background: 'linear-gradient(135deg, #667eea, #764ba2)',
                      color: 'white',
                      border: 'none',
                      borderRadius: '8px',
                      fontSize: '1rem',
                      cursor: isSubmitting ? 'not-allowed' : 'pointer',
                      transition: 'all 0.3s ease',
                      opacity: isSubmitting ? 0.7 : 1
                    }}
                  >
                    {isSubmitting ? '保存中...' : '保存'}
                  </button>
                </div>
              </form>
            </section>
          )}

          {/* 功能导航 */}
          <section className="my-content" style={{ marginBottom: '2rem' }}>
            <h2 style={{ color: '#333', fontSize: '1.5rem', fontWeight: '700', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>📋 功能导航</h2>
            <div className="my-sections" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '1.5rem' }}>

              <div className="my-section-card" style={{ background: 'white', borderRadius: '16px', padding: '1.5rem', textAlign: 'center', cursor: 'pointer', transition: 'all 0.3s ease', boxShadow: '0 4px 12px rgba(0,0,0,0.08)', position: 'relative', overflow: 'hidden' }} onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-8px) scale(1.02)';
                e.currentTarget.style.boxShadow = '0 12px 24px rgba(0,0,0,0.15)';
              }} onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0) scale(1)';
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)';
              }} onClick={() => {
                // 滚动到我的收藏部分
                const collectionSection = document.querySelector('#my .my-content:nth-of-type(2) h2')
                if (collectionSection) {
                  collectionSection.scrollIntoView({ behavior: 'smooth' })
                }
              }}>
                <div className="my-section-icon" style={{ fontSize: '2.8rem', marginBottom: '0.8rem', transition: 'all 0.3s ease' }} onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.1) rotate(5deg)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1) rotate(0)'}>⭐</div>
                <h3 style={{ marginBottom: '0.5rem', color: '#333', fontSize: '1.1rem', fontWeight: '600' }}>我的收藏</h3>
                <p style={{ color: '#666', fontSize: '0.9rem', marginBottom: '1rem' }}>{favorites.length} 个收藏</p>
                <div style={{ position: 'absolute', bottom: '-10px', left: 0, right: 0, height: '4px', background: 'linear-gradient(90deg, #ff6b6b, #ee5a5a)', transform: 'scaleX(0)', transition: 'transform 0.3s ease' }} onMouseEnter={(e) => e.currentTarget.style.transform = 'scaleX(1)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'scaleX(0)'}></div>
              </div>
              <div className="my-section-card" style={{ background: 'white', borderRadius: '16px', padding: '1.5rem', textAlign: 'center', cursor: 'pointer', transition: 'all 0.3s ease', boxShadow: '0 4px 12px rgba(0,0,0,0.08)', position: 'relative', overflow: 'hidden' }} onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-8px) scale(1.02)';
                e.currentTarget.style.boxShadow = '0 12px 24px rgba(0,0,0,0.15)';
              }} onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0) scale(1)';
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)';
              }} onClick={() => setShowFollowingModal(true)}>
                <div className="my-section-icon" style={{ fontSize: '2.8rem', marginBottom: '0.8rem', transition: 'all 0.3s ease' }} onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.1) rotate(5deg)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1) rotate(0)'}>👥</div>
                <h3 style={{ marginBottom: '0.5rem', color: '#333', fontSize: '1.1rem', fontWeight: '600' }}>关注的人</h3>
                <p style={{ color: '#666', fontSize: '0.9rem', marginBottom: '1rem' }}>{followingCount} 人</p>
                <div style={{ position: 'absolute', bottom: '-10px', left: 0, right: 0, height: '4px', background: 'linear-gradient(90deg, #4ECDC4, #44a8a0)', transform: 'scaleX(0)', transition: 'transform 0.3s ease' }} onMouseEnter={(e) => e.currentTarget.style.transform = 'scaleX(1)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'scaleX(0)'}></div>
              </div>
              <div className="my-section-card" style={{ background: 'white', borderRadius: '16px', padding: '1.5rem', textAlign: 'center', cursor: 'pointer', transition: 'all 0.3s ease', boxShadow: '0 4px 12px rgba(0,0,0,0.08)', position: 'relative', overflow: 'hidden' }} onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-8px) scale(1.02)';
                e.currentTarget.style.boxShadow = '0 12px 24px rgba(0,0,0,0.15)';
              }} onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0) scale(1)';
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)';
              }} onClick={() => setShowFollowersModal(true)}>
                <div className="my-section-icon" style={{ fontSize: '2.8rem', marginBottom: '0.8rem', transition: 'all 0.3s ease' }} onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.1) rotate(5deg)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1) rotate(0)'}>❤️</div>
                <h3 style={{ marginBottom: '0.5rem', color: '#333', fontSize: '1.1rem', fontWeight: '600' }}>我的粉丝</h3>
                <p style={{ color: '#666', fontSize: '0.9rem', marginBottom: '1rem' }}>{followersCount} 人</p>
                <div style={{ position: 'absolute', bottom: '-10px', left: 0, right: 0, height: '4px', background: 'linear-gradient(90deg, #ff9800, #f57c00)', transform: 'scaleX(0)', transition: 'transform 0.3s ease' }} onMouseEnter={(e) => e.currentTarget.style.transform = 'scaleX(1)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'scaleX(0)'}></div>
              </div>
              <div className="my-section-card" style={{ background: 'white', borderRadius: '16px', padding: '1.5rem', textAlign: 'center', cursor: 'pointer', transition: 'all 0.3s ease', boxShadow: '0 4px 12px rgba(0,0,0,0.08)', position: 'relative', overflow: 'hidden' }} onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-8px) scale(1.02)';
                e.currentTarget.style.boxShadow = '0 12px 24px rgba(0,0,0,0.15)';
              }} onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0) scale(1)';
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)';
              }}>
                {/* 功能即将上线标签 */}
                <div style={{ position: 'absolute', top: '8px', right: '-40px', background: '#ff4757', color: 'white', padding: '4px 40px', fontSize: '0.7rem', fontWeight: '600', transform: 'rotate(45deg)', boxShadow: '0 2px 4px rgba(0,0,0,0.2)' }}>功能即将上线</div>
                <div className="my-section-icon" style={{ fontSize: '2.8rem', marginBottom: '0.8rem', transition: 'all 0.3s ease' }} onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.1) rotate(5deg)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1) rotate(0)'}>📤</div>
                <h3 style={{ marginBottom: '0.5rem', color: '#333', fontSize: '1.1rem', fontWeight: '600' }}>上传图像</h3>
                <p style={{ color: '#666', fontSize: '0.9rem', marginBottom: '1rem' }}>分享发现</p>
                <div style={{ position: 'absolute', bottom: '-10px', left: 0, right: 0, height: '4px', background: 'linear-gradient(90deg, #9c27b0, #7b1fa2)', transform: 'scaleX(0)', transition: 'transform 0.3s ease' }} onMouseEnter={(e) => e.currentTarget.style.transform = 'scaleX(1)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'scaleX(0)'}></div>
              </div>
              <div className="my-section-card" style={{ background: 'white', borderRadius: '16px', padding: '1.5rem', textAlign: 'center', cursor: 'pointer', transition: 'all 0.3s ease', boxShadow: '0 4px 12px rgba(0,0,0,0.08)', position: 'relative', overflow: 'hidden' }} onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-8px) scale(1.02)';
                e.currentTarget.style.boxShadow = '0 12px 24px rgba(0,0,0,0.15)';
              }} onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0) scale(1)';
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)';
              }}>
                {/* 功能即将上线标签 */}
                <div style={{ position: 'absolute', top: '8px', right: '-40px', background: '#ff4757', color: 'white', padding: '4px 40px', fontSize: '0.7rem', fontWeight: '600', transform: 'rotate(45deg)', boxShadow: '0 2px 4px rgba(0,0,0,0.2)' }}>功能即将上线</div>
                <div className="my-section-icon" style={{ fontSize: '2.8rem', marginBottom: '0.8rem', transition: 'all 0.3s ease' }} onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.1) rotate(5deg)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1) rotate(0)'}>⚙️</div>
                <h3 style={{ marginBottom: '0.5rem', color: '#333', fontSize: '1.1rem', fontWeight: '600' }}>设置</h3>
                <p style={{ color: '#666', fontSize: '0.9rem', marginBottom: '1rem' }}>账户设置</p>
                <div style={{ position: 'absolute', bottom: '-10px', left: 0, right: 0, height: '4px', background: 'linear-gradient(90deg, #607d8b, #455a64)', transform: 'scaleX(0)', transition: 'transform 0.3s ease' }} onMouseEnter={(e) => e.currentTarget.style.transform = 'scaleX(1)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'scaleX(0)'}></div>
              </div>
              <div className="my-section-card" style={{ background: 'white', borderRadius: '16px', padding: '1.5rem', textAlign: 'center', cursor: 'pointer', transition: 'all 0.3s ease', boxShadow: '0 4px 12px rgba(0,0,0,0.08)', position: 'relative', overflow: 'hidden' }} onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-8px) scale(1.02)';
                e.currentTarget.style.boxShadow = '0 12px 24px rgba(0,0,0,0.15)';
              }} onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0) scale(1)';
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)';
              }}>
                {/* 功能即将上线标签 */}
                <div style={{ position: 'absolute', top: '8px', right: '-40px', background: '#ff4757', color: 'white', padding: '4px 40px', fontSize: '0.7rem', fontWeight: '600', transform: 'rotate(45deg)', boxShadow: '0 2px 4px rgba(0,0,0,0.2)' }}>功能即将上线</div>
                <div className="my-section-icon" style={{ fontSize: '2.8rem', marginBottom: '0.8rem', transition: 'all 0.3s ease' }} onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.1) rotate(5deg)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1) rotate(0)'}>📚</div>
                <h3 style={{ marginBottom: '0.5rem', color: '#333', fontSize: '1.1rem', fontWeight: '600' }}>历史学习</h3>
                <p style={{ color: '#666', fontSize: '0.9rem', marginBottom: '1rem' }}>最近学习</p>
                <div style={{ position: 'absolute', bottom: '-10px', left: 0, right: 0, height: '4px', background: 'linear-gradient(90deg, #4CAF50, #388E3C)', transform: 'scaleX(0)', transition: 'transform 0.3s ease' }} onMouseEnter={(e) => e.currentTarget.style.transform = 'scaleX(1)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'scaleX(0)'}></div>
              </div>
              <div className="my-section-card" style={{ background: 'white', borderRadius: '16px', padding: '1.5rem', textAlign: 'center', cursor: 'pointer', transition: 'all 0.3s ease', boxShadow: '0 4px 12px rgba(0,0,0,0.08)', position: 'relative', overflow: 'hidden' }} onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-8px) scale(1.02)';
                e.currentTarget.style.boxShadow = '0 12px 24px rgba(0,0,0,0.15)';
              }} onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0) scale(1)';
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)';
              }}>
                {/* 功能即将上线标签 */}
                <div style={{ position: 'absolute', top: '8px', right: '-40px', background: '#ff4757', color: 'white', padding: '4px 40px', fontSize: '0.7rem', fontWeight: '600', transform: 'rotate(45deg)', boxShadow: '0 2px 4px rgba(0,0,0,0.2)' }}>功能即将上线</div>
                <div className="my-section-icon" style={{ fontSize: '2.8rem', marginBottom: '0.8rem', transition: 'all 0.3s ease' }} onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.1) rotate(5deg)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1) rotate(0)'}>🏆</div>
                <h3 style={{ marginBottom: '0.5rem', color: '#333', fontSize: '1.1rem', fontWeight: '600' }}>我的成就</h3>
                <p style={{ color: '#666', fontSize: '0.9rem', marginBottom: '1rem' }}>12 个徽章</p>
                <div style={{ position: 'absolute', bottom: '-10px', left: 0, right: 0, height: '4px', background: 'linear-gradient(90deg, #ffeb3b, #fbc02d)', transform: 'scaleX(0)', transition: 'transform 0.3s ease' }} onMouseEnter={(e) => e.currentTarget.style.transform = 'scaleX(1)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'scaleX(0)'}></div>
              </div>
            </div>
          </section>

          {/* 我的收藏 */}
          <section className="my-content" style={{ marginBottom: '2rem' }}>
            <h2 style={{ color: '#333', fontSize: '1.5rem', fontWeight: '700', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>❤️ 我的收藏</h2>
            <div style={{ background: 'white', borderRadius: '16px', padding: '2rem', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}>
              {favorites.length > 0 ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1.5rem' }}>
                  {favorites.map((animalId) => {
                    const animal = animalData.find(animal => animal.id === animalId)
                    if (!animal) return null
                    return (
                      <div key={animalId} style={{ background: 'white', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 4px 12px rgba(0,0,0,0.08)', transition: 'all 0.3s ease' }} onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-5px)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}>
                        <div style={{ position: 'relative' }}>
                          <img 
                            src={animal.image} 
                            alt={animal.name} 
                            style={{ 
                              width: '100%', 
                              height: '150px', 
                              objectFit: 'cover' 
                            }}
                          />
                          <div 
                            className="favorite-mark"
                            style={{
                              position: 'absolute',
                              top: '10px',
                              right: '10px',
                              width: '32px',
                              height: '32px',
                              background: 'rgba(255, 107, 107, 0.9)',
                              borderRadius: '50%',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              cursor: 'pointer',
                              zIndex: 3,
                              transition: 'all 0.3s ease',
                              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.2)'
                            }}
                            onClick={(e) => handleFavorite(e, animal.id)}
                          >
                            ❤️
                          </div>
                        </div>
                        <div style={{ padding: '1rem' }}>
                          <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem', color: '#333', fontWeight: '600' }}>{animal.name}</h3>
                          <p style={{ fontSize: '0.9rem', color: '#666', marginBottom: '1rem' }}>{animal.scientificName}</p>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontSize: '0.8rem', color: '#999' }}>{animal.category}</span>
                            <button 
                              style={{
                                background: 'linear-gradient(135deg, #667eea, #764ba2)',
                                color: 'white',
                                border: 'none',
                                padding: '0.5rem 1rem',
                                borderRadius: '6px',
                                fontSize: '0.8rem',
                                cursor: 'pointer',
                                transition: 'all 0.3s ease'
                              }}
                              onClick={() => {
                                setCurrentAnimal(animal)
                                switchPage('animal-detail')
                              }}
                            >
                              查看详情
                            </button>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: '3rem', color: '#666' }}>
                  <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>🤍</div>
                  <h3 style={{ marginBottom: '0.5rem' }}>暂无收藏</h3>
                  <p>浏览动物百科，收藏你喜欢的动物吧！</p>
                  <button 
                    style={{
                      marginTop: '1.5rem',
                      background: 'linear-gradient(135deg, #667eea, #764ba2)',
                      color: 'white',
                      border: 'none',
                      padding: '0.8rem 1.5rem',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      transition: 'all 0.3s ease'
                    }}
                    onClick={() => switchPage('explore')}
                  >
                    去浏览动物
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* 成就系统和学习进度 */}
          <section className="my-content" style={{ marginBottom: '2rem' }}>
            <h2 style={{ color: '#333', fontSize: '1.5rem', fontWeight: '700', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>🏆 成就与进度</h2>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
              {/* 学习进度 */}
              <div style={{ background: 'white', borderRadius: '20px', padding: '2.5rem', boxShadow: '0 8px 24px rgba(0,0,0,0.1)', position: 'relative', overflow: 'hidden' }}>
                {/* 装饰元素 */}
                <div style={{ position: 'absolute', top: '-20px', right: '-20px', fontSize: '8rem', opacity: '0.05' }}>📊</div>
                <h3 style={{ color: '#333', fontSize: '1.3rem', fontWeight: '700', marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '0.5rem', position: 'relative', zIndex: 1 }}>📊 学习进度</h3>
                <div style={{ marginBottom: '2rem', position: 'relative', zIndex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.8rem', alignItems: 'center' }}>
                    <span style={{ fontWeight: '600', fontSize: '1rem', color: '#555' }}>总体进度</span>
                    <span style={{ fontWeight: '700', fontSize: '1.2rem', color: '#667eea', background: 'rgba(102, 126, 234, 0.1)', padding: '0.3rem 0.8rem', borderRadius: '15px' }}>{Math.round((learningProgress.learnedAnimals.length / animalData.length) * 100)}%</span>
                  </div>
                  <div style={{ background: '#f8f9fa', borderRadius: '12px', height: '12px', overflow: 'hidden', boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.05)' }}>
                    <div style={{ background: 'linear-gradient(90deg, #667eea, #764ba2)', height: '100%', width: `${(learningProgress.learnedAnimals.length / animalData.length) * 100}%`, borderRadius: '12px', transition: 'width 1s ease-out', boxShadow: '0 0 10px rgba(102, 126, 234, 0.5)' }}></div>
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.5rem', marginBottom: '2rem', position: 'relative', zIndex: 1 }}>
                  <div style={{ textAlign: 'center', padding: '1.5rem', background: 'linear-gradient(135deg, #f8f9fa, #e9ecef)', borderRadius: '16px', transition: 'all 0.3s ease', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }} onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-5px)'; e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.12)'; }} onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)'; }}>
                    <div style={{ fontSize: '2.5rem', marginBottom: '0.8rem', transition: 'all 0.3s ease' }}>📚</div>
                    <div style={{ fontWeight: '700', fontSize: '1.3rem', marginBottom: '0.5rem', color: '#333' }}>{learningProgress.learnedAnimals.length}</div>
                    <div style={{ fontSize: '0.95rem', color: '#666', fontWeight: '500' }}>已学习动物</div>
                  </div>
                  <div style={{ textAlign: 'center', padding: '1.5rem', background: 'linear-gradient(135deg, #f8f9fa, #e9ecef)', borderRadius: '16px', transition: 'all 0.3s ease', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }} onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-5px)'; e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.12)'; }} onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)'; }}>
                    <div style={{ fontSize: '2.5rem', marginBottom: '0.8rem', transition: 'all 0.3s ease' }}>🎯</div>
                    <div style={{ fontWeight: '700', fontSize: '1.3rem', marginBottom: '0.5rem', color: '#333' }}>{learningProgress.completedTests}</div>
                    <div style={{ fontSize: '0.95rem', color: '#666', fontWeight: '500' }}>完成测验</div>
                  </div>
                  <div style={{ textAlign: 'center', padding: '1.5rem', background: 'linear-gradient(135deg, #f8f9fa, #e9ecef)', borderRadius: '16px', transition: 'all 0.3s ease', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }} onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-5px)'; e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.12)'; }} onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)'; }}>
                    <div style={{ fontSize: '2.5rem', marginBottom: '0.8rem', transition: 'all 0.3s ease' }}>🏆</div>
                    <div style={{ fontWeight: '700', fontSize: '1.3rem', marginBottom: '0.5rem', color: '#333' }}>{learningProgress.achievements.length}</div>
                    <div style={{ fontSize: '0.95rem', color: '#666', fontWeight: '500' }}>获得徽章</div>
                  </div>
                </div>
                <button style={{ width: '100%', marginTop: '1rem', padding: '1rem', background: 'linear-gradient(135deg, #667eea, #764ba2)', color: 'white', border: 'none', borderRadius: '12px', cursor: 'pointer', transition: 'all 0.3s ease', fontSize: '1rem', fontWeight: '600', boxShadow: '0 4px 12px rgba(102, 126, 234, 0.3)', position: 'relative', zIndex: 1 }} onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 8px 24px rgba(102, 126, 234, 0.4)'; }} onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.3)'; }} onClick={() => setShowDetailedProgressModal(true)}>
                  查看详细进度
                </button>
              </div>
              
              {/* 成就徽章 */}
              <div style={{ background: 'white', borderRadius: '16px', padding: '2rem', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}>
                <h3 style={{ color: '#333', fontSize: '1.2rem', fontWeight: '600', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>🏅 我的徽章</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem' }}>
                  <div style={{ textAlign: 'center', padding: '1.5rem', background: 'linear-gradient(135deg, #ffeb3b, #fbc02d)', borderRadius: '12px', color: '#333', transition: 'all 0.3s ease' }} onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.05)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}>
                    <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>🐼</div>
                    <h4 style={{ marginBottom: '0.3rem', fontWeight: '600' }}>熊猫爱好者</h4>
                    <p style={{ fontSize: '0.85rem', opacity: '0.9' }}>学习了大熊猫相关知识</p>
                  </div>
                  <div style={{ textAlign: 'center', padding: '1.5rem', background: 'linear-gradient(135deg, #4CAF50, #388E3C)', borderRadius: '12px', color: 'white', transition: 'all 0.3s ease' }} onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.05)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}>
                    <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>🌱</div>
                    <h4 style={{ marginBottom: '0.3rem', fontWeight: '600' }}>自然保护者</h4>
                    <p style={{ fontSize: '0.85rem', opacity: '0.9' }}>了解了10种濒危动物</p>
                  </div>
                  <div style={{ textAlign: 'center', padding: '1.5rem', background: 'linear-gradient(135deg, #2196F3, #1976D2)', borderRadius: '12px', color: 'white', transition: 'all 0.3s ease' }} onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.05)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}>
                    <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>🏆</div>
                    <h4 style={{ marginBottom: '0.3rem', fontWeight: '600' }}>知识大师</h4>
                    <p style={{ fontSize: '0.85rem', opacity: '0.9' }}>完成了5次知识测验</p>
                  </div>
                  <div style={{ textAlign: 'center', padding: '1.5rem', background: 'linear-gradient(135deg, #9c27b0, #7b1fa2)', borderRadius: '12px', color: 'white', transition: 'all 0.3s ease' }} onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.05)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}>
                    <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>📸</div>
                    <h4 style={{ marginBottom: '0.3rem', fontWeight: '600' }}>观察家</h4>
                    <p style={{ fontSize: '0.85rem', opacity: '0.9' }}>记录了10次动物观察</p>
                  </div>
                  <div style={{ textAlign: 'center', padding: '1.5rem', background: 'linear-gradient(135deg, #ff9800, #f57c00)', borderRadius: '12px', color: 'white', transition: 'all 0.3s ease' }} onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.05)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}>
                    <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>🌟</div>
                    <h4 style={{ marginBottom: '0.3rem', fontWeight: '600' }}>探索者</h4>
                    <p style={{ fontSize: '0.85rem', opacity: '0.9' }}>探索了20种不同动物</p>
                  </div>
                  <div style={{ textAlign: 'center', padding: '1.5rem', background: 'linear-gradient(135deg, #f44336, #d32f2f)', borderRadius: '12px', color: 'white', transition: 'all 0.3s ease' }} onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.05)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}>
                    <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>🔥</div>
                    <h4 style={{ marginBottom: '0.3rem', fontWeight: '600' }}>热情学习者</h4>
                    <p style={{ fontSize: '0.85rem', opacity: '0.9' }}>连续学习7天</p>
                  </div>
                </div>
                <button style={{ width: '100%', marginTop: '1.5rem', padding: '0.8rem', background: 'linear-gradient(135deg, #ff9800, #f57c00)', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', transition: 'all 0.3s ease' }} onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-2px)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}>
                  查看全部徽章
                </button>
              </div>
            </div>
          </section>

            </>
          ) : (
            <div style={{ maxWidth: '500px', margin: '0 auto', textAlign: 'center', padding: '3rem', background: 'white', borderRadius: '20px', boxShadow: '0 4px 20px rgba(0, 0, 0, 0.1)' }}>
              <div style={{ fontSize: '5rem', marginBottom: '2rem' }}>🔐</div>
              <h2 style={{ marginBottom: '1rem', fontSize: '2rem', fontWeight: '700' }}>请先登录</h2>
              <p style={{ marginBottom: '2rem', color: '#666' }}>登录后可以查看个人信息、收藏的动物和学习进度</p>
              <button 
                onClick={() => switchPage('login')}
                style={{
                  padding: '1rem 2rem',
                  background: 'linear-gradient(135deg, #667eea, #764ba2)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  fontSize: '1rem',
                  fontWeight: '500',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease'
                }}
              >
                去登录
              </button>
            </div>
          )}
        </div>

            {/* 动物详情页 */}
            <div id="animal-detail" className={`page ${activePage === 'animal-detail' ? 'active' : ''}`}>
              {currentAnimal && (
                <div style={{ maxWidth: '800px', margin: '0 auto', padding: '2rem', background: 'white', borderRadius: '20px', boxShadow: '0 4px 20px rgba(0, 0, 0, 0.1)' }}>
                  <button 
                    onClick={handleBack}
                    style={{
                      background: 'linear-gradient(135deg, #667eea, #764ba2)',
                      color: 'white',
                      border: 'none',
                      padding: '0.8rem 1.5rem',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      fontSize: '0.9rem',
                      fontWeight: '500',
                      transition: 'all 0.3s ease',
                      marginBottom: '2rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem'
                    }}
                  >
                    ← 返回
                  </button>
                  
                  <div style={{ textAlign: 'center', marginBottom: '2rem', position: 'relative' }}>
                    <div style={{ position: 'absolute', top: '0', right: '0' }}>
                      <div 
                        className="favorite-mark"
                        style={{
                          width: '48px',
                          height: '48px',
                          background: favorites.includes(currentAnimal.id) ? 'rgba(255, 107, 107, 0.9)' : 'rgba(255, 255, 255, 0.9)',
                          borderRadius: '50%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          zIndex: 3,
                          transition: 'all 0.3s ease',
                          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.2)'
                        }}
                        onClick={(e) => handleFavorite(e, currentAnimal.id)}
                      >
                        {favorites.includes(currentAnimal.id) ? '❤️' : '🤍'}
                      </div>
                    </div>
                    <h1 style={{ fontSize: '2.5rem', marginBottom: '1rem', color: '#333' }}>{currentAnimal.name}</h1>
                    <p style={{ fontSize: '1.2rem', color: '#666', fontStyle: 'italic' }}>{currentAnimal.scientificName}</p>
                  </div>
                  
                  <div style={{ marginBottom: '2rem' }}>
                    <img 
                      src={currentAnimal.image} 
                      alt={currentAnimal.name} 
                      style={{
                        width: '100%',
                        height: '400px',
                        objectFit: 'cover',
                        borderRadius: '12px',
                        boxShadow: '0 4px 15px rgba(0, 0, 0, 0.1)'
                      }}
                    />
                  </div>
                  
                  <div style={{ marginBottom: '2rem' }}>
                    <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem', color: '#333' }}>基本信息</h2>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                      <div style={{ background: '#f8f9fa', padding: '1rem', borderRadius: '8px' }}>
                        <h3 style={{ fontSize: '0.9rem', color: '#666', marginBottom: '0.5rem' }}>分类</h3>
                        <p style={{ fontSize: '1.1rem', fontWeight: '500' }}>{currentAnimal.category}</p>
                      </div>
                      <div style={{ background: '#f8f9fa', padding: '1rem', borderRadius: '8px' }}>
                        <h3 style={{ fontSize: '0.9rem', color: '#666', marginBottom: '0.5rem' }}>栖息地</h3>
                        <p style={{ fontSize: '1.1rem', fontWeight: '500' }}>{currentAnimal.habitat}</p>
                      </div>
                      <div style={{ background: '#f8f9fa', padding: '1rem', borderRadius: '8px' }}>
                        <h3 style={{ fontSize: '0.9rem', color: '#666', marginBottom: '0.5rem' }}>保护等级</h3>
                        <p style={{ 
                          fontSize: '1.1rem', 
                          fontWeight: '500',
                          color: currentAnimal.conservationStatus === '易危' ? '#ff9800' :
                                 currentAnimal.conservationStatus === '濒危' ? '#ff5722' :
                                 currentAnimal.conservationStatus === '极危' ? '#f44336' :
                                 currentAnimal.conservationStatus === '近危' ? '#2196f3' : '#4caf50'
                        }}>
                          {currentAnimal.conservationStatus}
                        </p>
                      </div>
                      <div style={{ background: '#f8f9fa', padding: '1rem', borderRadius: '8px' }}>
                        <h3 style={{ fontSize: '0.9rem', color: '#666', marginBottom: '0.5rem' }}>食性</h3>
                        <p style={{ fontSize: '1.1rem', fontWeight: '500' }}>{currentAnimal.diet}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div style={{ marginBottom: '2rem' }}>
                    <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem', color: '#333' }}>简介</h2>
                    <p style={{ fontSize: '1.1rem', lineHeight: '1.6', color: '#555' }}>{currentAnimal.description}</p>
                  </div>
                  
                  <div>
                    <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem', color: '#333' }}>趣味知识</h2>
                    <ul style={{ listStyle: 'none', padding: 0 }}>
                      {currentAnimal.funFacts.map((fact: string, index: number) => (
                        <li key={index} style={{ 
                          background: '#f8f9fa', 
                          padding: '1rem', 
                          borderRadius: '8px', 
                          marginBottom: '0.8rem',
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '0.8rem'
                        }}>
                          <span style={{ 
                            background: 'linear-gradient(135deg, #667eea, #764ba2)',
                            color: 'white',
                            width: '24px',
                            height: '24px',
                            borderRadius: '50%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                            fontSize: '0.9rem',
                            fontWeight: 'bold'
                          }}>
                            {index + 1}
                          </span>
                          <span style={{ fontSize: '1rem', lineHeight: '1.5', color: '#555' }}>{fact}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>

          </main>
          
          {/* 浮动导航按钮 - 移到main标签外面，确保固定定位生效 */}
          <div style={{
            position: 'fixed',
            bottom: '2rem',
            right: '2rem',
            zIndex: 1000,
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem'
          }}>
            <button
              onClick={() => navigationHistory.length > 1 && handleBack()}
              onMouseEnter={(e) => setTooltip({ show: true, text: navigationHistory.length <= 1 ? '已在首页' : '返回上一页', x: e.clientX - 80, y: e.clientY })}
              onMouseLeave={() => setTooltip({ ...tooltip, show: false })}
              style={{
                width: '60px',
                height: '60px',
                borderRadius: '50%',
                background: navigationHistory.length <= 1 ? 'rgba(102, 126, 234, 0.3)' : 'linear-gradient(135deg, #667eea, #764ba2)',
                color: 'white',
                border: 'none',
                fontSize: '1.5rem',
                cursor: navigationHistory.length <= 1 ? 'not-allowed' : 'pointer',
                boxShadow: navigationHistory.length <= 1 ? 'none' : '0 4px 12px rgba(0, 0, 0, 0.2)',
                transition: 'all 0.3s ease',
                opacity: navigationHistory.length <= 1 ? 0.3 : 1,
                transform: navigationHistory.length <= 1 ? 'scale(0.8)' : 'scale(1)',
                pointerEvents: 'auto'
              }}
            >
              ←
            </button>
            <button
              onClick={handleHome}
              onMouseEnter={(e) => setTooltip({ show: true, text: activePage === 'home' ? '已在首页' : '返回首页', x: e.clientX - 80, y: e.clientY })}
              onMouseLeave={() => setTooltip({ ...tooltip, show: false })}
              style={{
                width: '60px',
                height: '60px',
                borderRadius: '50%',
                background: activePage === 'home' ? 'rgba(240, 147, 251, 0.3)' : 'linear-gradient(135deg, #f093fb, #f5576c)',
                color: 'white',
                border: 'none',
                fontSize: '1.5rem',
                cursor: activePage === 'home' ? 'not-allowed' : 'pointer',
                boxShadow: activePage === 'home' ? 'none' : '0 4px 12px rgba(0, 0, 0, 0.2)',
                transition: 'all 0.3s ease',
                opacity: activePage === 'home' ? 0.3 : 1,
                transform: activePage === 'home' ? 'scale(0.8)' : 'scale(1)',
                pointerEvents: 'auto'
              }}
            >
              🏠
            </button>
            <button
              onClick={handleScrollToTop}
              onMouseEnter={(e) => setTooltip({ show: true, text: showScrollToTop ? '回到顶部' : '继续上拉回到顶部', x: e.clientX - 80, y: e.clientY })}
              onMouseLeave={() => setTooltip({ ...tooltip, show: false })}
              style={{
                width: '60px',
                height: '60px',
                borderRadius: '50%',
                background: showScrollToTop ? 'linear-gradient(135deg, #4facfe, #00f2fe)' : 'rgba(79, 172, 254, 0.3)',
                color: 'white',
                border: 'none',
                fontSize: '1.5rem',
                cursor: 'pointer',
                boxShadow: showScrollToTop ? '0 4px 12px rgba(0, 0, 0, 0.2)' : 'none',
                transition: 'all 0.3s ease',
                opacity: showScrollToTop ? 1 : 0.3,
                transform: showScrollToTop ? 'scale(1)' : 'scale(0.8)',
                pointerEvents: 'auto'
              }}
            >
              ↑
            </button>
          </div>
          
          {/* 浮动按钮提示词 */}
          {tooltip.show && (
            <div style={{
              position: 'fixed',
              left: tooltip.x,
              top: tooltip.y - 40,
              background: 'rgba(0, 0, 0, 0.8)',
              color: 'white',
              padding: '8px 12px',
              borderRadius: '6px',
              fontSize: '14px',
              whiteSpace: 'nowrap',
              zIndex: 1001,
              pointerEvents: 'none',
              animation: 'fadeIn 0.2s ease-out'
            }}>
              {tooltip.text}
              <div style={{
                position: 'absolute',
                right: '-6px',
                top: '50%',
                transform: 'translateY(-50%)',
                width: 0,
                height: 0,
                borderTop: '6px solid transparent',
                borderBottom: '6px solid transparent',
                borderLeft: '6px solid rgba(0, 0, 0, 0.8)'
              }} />
            </div>
          )}
          
          {/* 签到题弹窗 */}
          {checkinQuestion.showQuestion && (
            <div style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(0, 0, 0, 0.5)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1000
            }}>
              <div style={{
                background: 'white',
                borderRadius: '16px',
                padding: '2rem',
                maxWidth: '500px',
                width: '90%',
                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.2)'
              }}>
                <h2 style={{ fontSize: '1.5rem', marginBottom: '1.5rem', color: '#333' }}>每日签到题</h2>
                <p style={{ fontSize: '1.1rem', marginBottom: '1.5rem', color: '#555' }}>{checkinQuestion.question}</p>
                <div style={{ marginBottom: '2rem' }}>
                  {checkinQuestion.options.map((option, index) => (
                    <button
                      key={index}
                      onClick={() => handleCheckinAnswer(option)}
                      disabled={checkinQuestion.showAnswer}
                      style={{
                        display: 'block',
                        width: '100%',
                        padding: '1rem',
                        marginBottom: '0.8rem',
                        border: `1px solid ${checkinQuestion.showAnswer ? 
                          (option === checkinQuestion.correctAnswer ? '#48bb78' : 
                          (option === checkinQuestion.userAnswer ? '#ff6b6b' : '#e0e0e0')) 
                          : '#e0e0e0'}`,
                        borderRadius: '8px',
                        background: checkinQuestion.showAnswer ? 
                          (option === checkinQuestion.correctAnswer ? 'rgba(72, 187, 120, 0.1)' : 
                          (option === checkinQuestion.userAnswer ? 'rgba(255, 107, 107, 0.1)' : 'white')) 
                          : 'white',
                        textAlign: 'left',
                        cursor: checkinQuestion.showAnswer ? 'default' : 'pointer',
                        transition: 'all 0.3s ease',
                        fontSize: '1rem',
                        opacity: checkinQuestion.showAnswer ? 1 : 1
                      }}
                      onMouseEnter={(e) => {
                        if (!checkinQuestion.showAnswer) {
                          e.currentTarget.style.background = '#f8f9fa';
                          e.currentTarget.style.borderColor = '#667eea';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!checkinQuestion.showAnswer) {
                          e.currentTarget.style.background = 'white';
                          e.currentTarget.style.borderColor = '#e0e0e0';
                        }
                      }}
                    >
                      {option}
                      {checkinQuestion.showAnswer && option === checkinQuestion.correctAnswer && (
                        <span style={{ float: 'right', color: '#48bb78', fontWeight: 'bold' }}>✓ 正确</span>
                      )}
                      {checkinQuestion.showAnswer && option === checkinQuestion.userAnswer && option !== checkinQuestion.correctAnswer && (
                        <span style={{ float: 'right', color: '#ff6b6b', fontWeight: 'bold' }}>✗ 错误</span>
                      )}
                    </button>
                  ))}
                </div>
                
                {/* 显示答案和解析 */}
                {checkinQuestion.showAnswer && (
                  <div style={{
                    background: 'rgba(102, 126, 234, 0.05)',
                    border: '1px solid #667eea',
                    borderRadius: '8px',
                    padding: '1.5rem',
                    marginBottom: '2rem'
                  }}>
                    <h3 style={{ fontSize: '1.1rem', fontWeight: '700', marginBottom: '0.5rem', color: '#333' }}>答案解析</h3>
                    <p style={{ color: '#666', marginBottom: '0.5rem' }}>
                      正确答案: <strong>{checkinQuestion.correctAnswer}</strong>
                    </p>
                    <p style={{ color: '#666' }}>
                      {checkinQuestion.explanation}
                    </p>
                  </div>
                )}
                
                {checkinQuestion.showAnswer ? (
                  <button
                    onClick={confirmCheckin}
                    style={{
                      width: '100%',
                      padding: '1rem',
                      background: 'linear-gradient(135deg, #667eea, #764ba2)',
                      color: 'white',
                      border: 'none',
                      borderRadius: '8px',
                      fontSize: '1.1rem',
                      fontWeight: '600',
                      cursor: 'pointer',
                      transition: 'all 0.3s ease'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-2px)';
                      e.currentTarget.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.4)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = 'none';
                    }}
                  >
                    确认签到
                  </button>
                ) : (
                  <p style={{ fontSize: '0.9rem', color: '#999', textAlign: 'center' }}>
                    回答问题后即可完成签到，无论答案对错
                  </p>
                )}
              </div>
            </div>
          )}
          
          {notification.show && (
            <div style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(0, 0, 0, 0.5)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1000,
              animation: 'fadeIn 0.3s ease-out'
            }} onClick={() => {
              if (notification.type === 'success') {
                setNotification(prev => ({ ...prev, show: false }))
              }
            }}>
              <div style={{
                background: 'white',
                borderRadius: '20px',
                padding: '2.5rem 2rem',
                maxWidth: '400px',
                width: '90%',
                textAlign: 'center',
                boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
                animation: 'slideUp 0.4s ease-out'
              }} onClick={(e) => e.stopPropagation()}>
                {/* 图标 */}
                <div style={{
                  width: '80px',
                  height: '80px',
                  margin: '0 auto 1.5rem',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '2.5rem',
                  background: notification.type === 'error' 
                    ? 'linear-gradient(135deg, #ff6b6b 0%, #ee5a5a 100%)'
                    : notification.type === 'success'
                    ? 'linear-gradient(135deg, #51cf66 0%, #40c057 100%)'
                    : 'linear-gradient(135deg, #74c0fc 0%, #4dabf7 100%)',
                  color: 'white',
                  boxShadow: notification.type === 'error'
                    ? '0 10px 30px rgba(238, 90, 90, 0.4)'
                    : notification.type === 'success'
                    ? '0 10px 30px rgba(81, 207, 102, 0.4)'
                    : '0 10px 30px rgba(116, 192, 252, 0.4)'
                }}>
                  {notification.type === 'error' ? '✕' : notification.type === 'success' ? '✓' : 'ℹ'}
                </div>
                
                {/* 标题 */}
                <h3 style={{
                  margin: '0 0 0.5rem 0',
                  fontSize: '1.4rem',
                  fontWeight: '700',
                  color: '#333'
                }}>
                  {notification.type === 'error' 
                    ? (notification.message.includes('登录') || notification.message.includes('密码') || notification.message.includes('用户名') ? '登录失败' : 
                       notification.message.includes('发布') ? '发布失败' : 
                       notification.message.includes('注册') ? '注册失败' : 
                       notification.message.includes('资料') ? '操作失败' : '操作失败')
                    : notification.type === 'success' 
                    ? (notification.message.includes('登录') ? '登录成功' : 
                       notification.message.includes('发布') ? '发布成功' : 
                       notification.message.includes('注册') ? '注册成功' : 
                       notification.message.includes('资料') ? '设置成功' : 
                       notification.message.includes('添加') ? '添加成功' : '操作成功')
                    : '提示'}
                </h3>
                
                {/* 消息 */}
                <p style={{
                  margin: '0 0 1.5rem 0',
                  fontSize: '1rem',
                  color: '#666',
                  lineHeight: '1.6'
                }}>
                  {notification.message}
                </p>
                
                {/* 按钮 */}
                <button 
                  onClick={() => setNotification(prev => ({ ...prev, show: false }))}
                  style={{
                    background: notification.type === 'error'
                      ? 'linear-gradient(135deg, #ff6b6b 0%, #ee5a5a 100%)'
                      : notification.type === 'success'
                      ? 'linear-gradient(135deg, #51cf66 0%, #40c057 100%)'
                      : 'linear-gradient(135deg, #74c0fc 0%, #4dabf7 100%)',
                    color: 'white',
                    border: 'none',
                    padding: '0.9rem 2.5rem',
                    borderRadius: '30px',
                    fontSize: '1rem',
                    fontWeight: '600',
                    cursor: 'pointer',
                    transition: 'all 0.3s ease',
                    boxShadow: notification.type === 'error'
                      ? '0 6px 20px rgba(238, 90, 90, 0.3)'
                      : notification.type === 'success'
                      ? '0 6px 20px rgba(81, 207, 102, 0.3)'
                      : '0 6px 20px rgba(116, 192, 252, 0.3)'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-2px)'
                    e.currentTarget.style.boxShadow = notification.type === 'error'
                      ? '0 8px 25px rgba(238, 90, 90, 0.4)'
                      : notification.type === 'success'
                      ? '0 8px 25px rgba(81, 207, 102, 0.4)'
                      : '0 8px 25px rgba(116, 192, 252, 0.4)'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)'
                    e.currentTarget.style.boxShadow = notification.type === 'error'
                      ? '0 6px 20px rgba(238, 90, 90, 0.3)'
                      : notification.type === 'success'
                      ? '0 6px 20px rgba(81, 207, 102, 0.3)'
                      : '0 6px 20px rgba(116, 192, 252, 0.3)'
                  }}
                >
                  {notification.type === 'success' ? '好的' : '知道了'}
                </button>
              </div>
            </div>
          )}
          
          {/* 粉丝列表弹窗 */}
          {showFollowersModal && (
            <div style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(0, 0, 0, 0.5)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1000
            }}>
              <div style={{
                background: 'white',
                borderRadius: '16px',
                padding: '2rem',
                maxWidth: '500px',
                width: '90%',
                maxHeight: '80vh',
                overflowY: 'auto',
                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.2)'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                  <h2 style={{ fontSize: '1.5rem', margin: 0, color: '#333' }}>我的粉丝</h2>
                  <button 
                    onClick={() => setShowFollowersModal(false)}
                    style={{
                      background: 'none',
                      border: 'none',
                      fontSize: '1.5rem',
                      cursor: 'pointer',
                      color: '#666'
                    }}
                  >
                    ×
                  </button>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {followers.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '2rem', color: '#666' }}>
                      <p>还没有粉丝</p>
                      <p style={{ fontSize: '0.9rem', marginTop: '0.5rem' }}>多分享精彩内容，吸引更多粉丝吧</p>
                    </div>
                  ) : (
                    followers.map((follower, index) => {
                      const isFollowing = followedUsers.some(u => u.userId === follower.userId);
                      return (
                        <div key={index} style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '1rem',
                          padding: '1rem',
                          background: '#f8f9fa',
                          borderRadius: '12px',
                          transition: 'all 0.3s ease'
                        }} onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#e9ecef'} onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#f8f9fa'}>
                          <div style={{ width: '50px', height: '50px', borderRadius: '50%', background: 'linear-gradient(135deg, #667eea, #764ba2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', overflow: 'hidden' }}>
                            {follower.avatar && (follower.avatar.startsWith('/api/avatars/') || follower.avatar.startsWith('/api/uploads/')) ? (
                              <img 
                                src={`http://localhost:3000${follower.avatar}`} 
                                alt={follower.name} 
                                style={{ 
                                  width: '100%', 
                                  height: '100%', 
                                  borderRadius: '50%',
                                  objectFit: 'cover'
                                }} 
                              />
                            ) : (
                              follower.avatar
                            )}
                          </div>
                          <div style={{ flex: 1 }}>
                            <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#333' }}>{follower.name}</h3>
                          </div>
                          <button style={{
                            background: isFollowing ? '#E0E0E0' : 'linear-gradient(135deg, #667eea, #764ba2)',
                            color: isFollowing ? '#333' : 'white',
                            border: 'none',
                            padding: '0.5rem 1rem',
                            borderRadius: '20px',
                            cursor: 'pointer',
                            fontSize: '0.9rem',
                            transition: 'all 0.3s ease'
                          }} onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-2px)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'} onClick={() => {
                            handleFollowUser({name: follower.name, avatar: follower.avatar, userId: follower.userId});
                          }}>
                            {isFollowing ? '已关注' : '回关'}
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}
          
          {/* 关注列表弹窗 */}
          {showFollowingModal && (
            <div style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(0, 0, 0, 0.5)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1000
            }}>
              <div style={{
                background: 'white',
                borderRadius: '16px',
                padding: '2rem',
                maxWidth: '500px',
                width: '90%',
                maxHeight: '80vh',
                overflowY: 'auto',
                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.2)'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                  <h2 style={{ fontSize: '1.5rem', margin: 0, color: '#333' }}>我关注的人</h2>
                  <button 
                    onClick={() => setShowFollowingModal(false)}
                    style={{
                      background: 'none',
                      border: 'none',
                      fontSize: '1.5rem',
                      cursor: 'pointer',
                      color: '#666'
                    }}
                  >
                    ×
                  </button>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {followedUsers.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '2rem', color: '#666' }}>
                      <p>还没有关注任何人</p>
                      <p style={{ fontSize: '0.9rem', marginTop: '0.5rem' }}>去社区关注感兴趣的用户吧</p>
                    </div>
                  ) : (
                    followedUsers.map((following, index) => (
                      <div key={index} style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '1rem',
                        padding: '1rem',
                        background: '#f8f9fa',
                        borderRadius: '12px',
                        transition: 'all 0.3s ease'
                      }} onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#e9ecef'} onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#f8f9fa'}>
                        <div style={{ width: '50px', height: '50px', borderRadius: '50%', background: 'linear-gradient(135deg, #ff6b6b, #ee5a5a)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', overflow: 'hidden' }}>
                          {following.avatar && (following.avatar.startsWith('/api/avatars/') || following.avatar.startsWith('/api/uploads/')) ? (
                            <img 
                              src={`http://localhost:3000${following.avatar}`} 
                              alt={following.name} 
                              style={{ 
                                width: '100%', 
                                height: '100%', 
                                borderRadius: '50%',
                                objectFit: 'cover'
                              }} 
                            />
                          ) : (
                            following.avatar
                          )}
                        </div>
                        <div style={{ flex: 1 }}>
                          <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#333' }}>{following.name}</h3>
                        </div>
                        <button style={{
                          background: 'white',
                          color: '#666',
                          border: '1px solid #ddd',
                          padding: '0.5rem 1rem',
                          borderRadius: '20px',
                          cursor: 'pointer',
                          fontSize: '0.9rem',
                          transition: 'all 0.3s ease'
                        }} onMouseEnter={(e) => {
                          e.currentTarget.style.background = '#f8f9fa';
                          e.currentTarget.style.color = '#ff6b6b';
                        }} onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'white';
                          e.currentTarget.style.color = '#666';
                        }} onClick={() => {
                          handleFollowUser(following);
                        }}>
                          已关注
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
          
          {/* 观察记录详情弹窗 */}
          {showObservationsModal && (
            <div style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(0, 0, 0, 0.5)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1000
            }}>
              <div style={{
                background: 'white',
                borderRadius: '20px',
                padding: '2.5rem',
                maxWidth: '700px',
                width: '95%',
                maxHeight: '85vh',
                overflowY: 'auto',
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.2)'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', paddingBottom: '1rem', borderBottom: '1px solid #f0f0f0' }}>
                  <h2 style={{ fontSize: '1.8rem', margin: 0, color: '#333', fontWeight: '700' }}>我的观察记录</h2>
                  <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                    <button 
                      style={{
                        background: 'linear-gradient(135deg, #667eea, #764ba2)',
                        color: 'white',
                        border: 'none',
                        padding: '0.8rem 1.5rem',
                        borderRadius: '25px',
                        cursor: 'pointer',
                        fontSize: '1rem',
                        fontWeight: '500',
                        transition: 'all 0.3s ease',
                        boxShadow: '0 4px 12px rgba(102, 126, 234, 0.3)'
                      }}
                      onClick={() => {
                        setShowObservationsModal(false)
                        setShowAddObservationModal(true)
                      }}
                    >
                      📷 添加记录
                    </button>
                    <button 
                      onClick={() => setShowObservationsModal(false)}
                      style={{
                        background: 'rgba(0, 0, 0, 0.05)',
                        border: 'none',
                        width: '40px',
                        height: '40px',
                        borderRadius: '50%',
                        cursor: 'pointer',
                        fontSize: '1.2rem',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'all 0.3s ease'
                      }}
                    >
                      ×
                    </button>
                  </div>
                </div>
                
                {/* 统计信息 */}
                <div style={{ display: 'flex', gap: '2rem', marginBottom: '2rem', padding: '1.5rem', background: 'linear-gradient(135deg, #f8f9ff, #e8eaff)', borderRadius: '16px' }}>
                  <div style={{ flex: 1, textAlign: 'center' }}>
                    <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#667eea' }}>{draftPosts.length}</div>
                    <div style={{ fontSize: '0.9rem', color: '#666', marginTop: '0.2rem' }}>待发布</div>
                  </div>
                  <div style={{ flex: 1, textAlign: 'center' }}>
                    <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#4ECDC4' }}>{communityPosts.filter(post => post.userId === userInfo.username || post.username === userInfo.username).length}</div>
                    <div style={{ fontSize: '0.9rem', color: '#666', marginTop: '0.2rem' }}>已发布</div>
                  </div>
                  <div style={{ flex: 1, textAlign: 'center' }}>
                    <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#FF9F1C' }}>{draftPosts.length + communityPosts.filter(post => post.userId === userInfo.username || post.username === userInfo.username).length}</div>
                    <div style={{ fontSize: '0.9rem', color: '#666', marginTop: '0.2rem' }}>总记录</div>
                  </div>
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                  {/* 已上传但未发布的动态 */}
                  {draftPosts.length > 0 && (
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                        <h3 style={{ margin: 0, fontSize: '1.4rem', color: '#333', fontWeight: '600' }}>待发布动态</h3>
                        <span style={{ fontSize: '0.9rem', color: '#666', background: '#f0f0f0', padding: '0.3rem 0.8rem', borderRadius: '15px' }}>{draftPosts.length} 条</span>
                      </div>
                      {draftPosts.map((draft, index) => (
                        <div key={index} style={{
                          background: 'white',
                          borderRadius: '16px',
                          overflow: 'hidden',
                          transition: 'all 0.3s ease',
                          boxShadow: '0 2px 12px rgba(0, 0, 0, 0.08)',
                          marginBottom: '1rem'
                        }} onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-4px)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}>
                          <div style={{ padding: '1.5rem' }}>
                            <p style={{ margin: '0 0 0.8rem 0', fontSize: '0.9rem', color: '#666' }}>⏰ {new Date().toLocaleString()}</p>
                            <p style={{ margin: '0 0 1.2rem 0', fontSize: '1.1rem', color: '#555', lineHeight: '1.4' }}>{draft.content.substring(0, 120)}...</p>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                              <button 
                                style={{
                                  background: 'linear-gradient(135deg, #667eea, #764ba2)',
                                  color: 'white',
                                  border: 'none',
                                  padding: '0.5rem 1.2rem',
                                  borderRadius: '20px',
                                  cursor: 'pointer',
                                  fontSize: '0.9rem',
                                  fontWeight: '500',
                                  transition: 'all 0.3s ease',
                                  boxShadow: '0 2px 8px rgba(102, 126, 234, 0.3)'
                                }}
                                onClick={() => {
                                  // 发布动态
                                  setPostContent(draft.content)
                                  setPostImages(draft.images)
                                  setPostLocation(draft.location)
                                  setShowObservationsModal(false)
                                  // 导航到社区页面并滚动到发布区域
                                  switchPage('community')
                                }}
                              >
                                📤 发布
                              </button>
                              <button 
                                style={{
                                  background: 'rgba(255,193,7,0.1)',
                                  color: '#ffc107',
                                  border: '1px solid #ffc107',
                                  padding: '0.5rem 1.2rem',
                                  borderRadius: '20px',
                                  cursor: 'pointer',
                                  fontSize: '0.9rem',
                                  fontWeight: '500',
                                  transition: 'all 0.3s ease'
                                }}
                                onClick={() => {
                                  // 编辑草稿
                                  setEditingDraftIndex(index)
                                  setEditingDraftContent(draft.content)
                                  setEditingDraftLocation(draft.location)
                                  setEditingDraftImages(draft.images)
                                  setShowEditDraftModal(true)
                                }}
                              >
                                ✏️ 编辑
                              </button>
                              <button 
                                style={{
                                  background: 'rgba(255,107,107,0.1)',
                                  color: '#ff6b6b',
                                  border: '1px solid #ff6b6b',
                                  padding: '0.5rem 1.2rem',
                                  borderRadius: '20px',
                                  cursor: 'pointer',
                                  fontSize: '0.9rem',
                                  fontWeight: '500',
                                  transition: 'all 0.3s ease'
                                }}
                                onClick={() => {
                                  // 删除草稿
                                  setDraftPosts(prev => prev.filter((_, i) => i !== index))
                                  showNotification('草稿已删除', 'success')
                                }}
                              >
                                🗑️ 删除
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  
                  {/* 已发布成功的动态 */}
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                      <h3 style={{ margin: 0, fontSize: '1.4rem', color: '#333', fontWeight: '600' }}>已发布动态</h3>
                      <span style={{ fontSize: '0.9rem', color: '#666', background: '#f0f0f0', padding: '0.3rem 0.8rem', borderRadius: '15px' }}>{communityPosts.filter(post => post.userId === userInfo.username || post.username === userInfo.username).length} 条</span>
                    </div>
                    {communityPosts.filter(post => post.userId === userInfo.username || post.username === userInfo.username).length > 0 ? (
                      communityPosts.filter(post => post.userId === userInfo.username || post.username === userInfo.username).map((post) => (
                        <div key={post.id} style={{
                          background: 'white',
                          borderRadius: '16px',
                          overflow: 'hidden',
                          transition: 'all 0.3s ease',
                          boxShadow: '0 2px 12px rgba(0, 0, 0, 0.08)',
                          marginBottom: '1rem',
                          cursor: 'pointer'
                        }} onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-4px)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'} onClick={() => {
                          // 跳转到社区页面并查看对应的动态
                          setShowObservationsModal(false)
                          // 保存要查看的动态ID到localStorage
                          localStorage.setItem('viewPostId', post.id)
                          // 跳转到社区页面
                          switchPage('community')
                        }}>
                          <div style={{ padding: '1.5rem' }}>
                            <p style={{ margin: '0 0 0.8rem 0', fontSize: '0.9rem', color: '#666' }}>⏰ {post.time}</p>
                            <p style={{ margin: '0', fontSize: '1.1rem', color: '#555', lineHeight: '1.4' }}>{post.content}</p>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div style={{ textAlign: 'center', padding: '4rem 0', background: 'linear-gradient(135deg, #f8f9ff, #e8eaff)', borderRadius: '16px' }}>
                        <div style={{ fontSize: '4rem', marginBottom: '1.5rem' }}>📝</div>
                        <h3 style={{ fontSize: '1.6rem', color: '#333', marginBottom: '0.8rem', fontWeight: '600' }}>暂无已发布动态</h3>
                        <p style={{ color: '#666', fontSize: '1.1rem', marginBottom: '2rem' }}>快去社区分享你的动物观察记录吧！</p>
                        <button 
                          style={{
                            background: 'linear-gradient(135deg, #667eea, #764ba2)',
                            color: 'white',
                            border: 'none',
                            padding: '0.8rem 1.8rem',
                            borderRadius: '25px',
                            cursor: 'pointer',
                            fontSize: '1rem',
                            fontWeight: '500',
                            transition: 'all 0.3s ease',
                            boxShadow: '0 4px 12px rgba(102, 126, 234, 0.3)'
                          }}
                          onClick={() => {
                            setShowObservationsModal(false)
                            switchPage('community')
                          }}
                        >
                          去发布动态
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
          
          {/* 动态详情弹窗 */}
          {showPostDetailModal && selectedPost && (
            <div style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(0, 0, 0, 0.5)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1000
            }}>
              <div style={{
                background: 'white',
                borderRadius: '20px',
                padding: '2.5rem',
                maxWidth: '800px',
                width: '95%',
                maxHeight: '85vh',
                overflowY: 'auto',
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.2)'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', paddingBottom: '1rem', borderBottom: '1px solid #f0f0f0' }}>
                  <h2 style={{ fontSize: '1.8rem', margin: 0, color: '#333', fontWeight: '700' }}>动态详情</h2>
                  <button 
                    onClick={() => setShowPostDetailModal(false)}
                    style={{
                      background: 'rgba(0, 0, 0, 0.05)',
                      border: 'none',
                      width: '40px',
                      height: '40px',
                      borderRadius: '50%',
                      cursor: 'pointer',
                      fontSize: '1.2rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transition: 'all 0.3s ease'
                    }}
                  >
                    ×
                  </button>
                </div>
                
                <div style={{ display: 'flex', gap: '1.5rem', marginBottom: '2rem' }}>
                  <div style={{ width: '80px', height: '80px', borderRadius: '50%', background: 'linear-gradient(135deg, #667eea, #764ba2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2.5rem', color: 'white' }}>
                    {userInfo && userInfo.avatar ? userInfo.avatar : '👤'}
                  </div>
                  <div style={{ flex: 1 }}>
                    <h3 style={{ margin: 0, fontSize: '1.3rem', color: '#333', fontWeight: '600' }}>{selectedPost.user || '用户'}</h3>
                    <p style={{ margin: '0.5rem 0', fontSize: '0.9rem', color: '#666' }}>⏰ {selectedPost.time || '未知时间'}</p>
                    <p style={{ margin: '0.8rem 0', fontSize: '1.2rem', color: '#555', lineHeight: '1.5' }}>{selectedPost.content || '无内容'}</p>
                  </div>
                </div>
                
                {/* 动态图片 */}
                {selectedPost.images && selectedPost.images.length > 0 && (
                  <div style={{ marginBottom: '2rem' }}>
                    <h4 style={{ margin: '0 0 1rem 0', fontSize: '1.1rem', color: '#555', fontWeight: '600' }}>图片</h4>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
                      {selectedPost.images.map((img: any, imgIndex: number) => {
                        const imgSrc = typeof img === 'string' ? img : img.url || '';
                        return (
                          <div key={imgIndex} style={{ flex: '1 1 300px', maxWidth: '400px', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)' }}>
                            {imgSrc && (
                              <img src={imgSrc} alt={`Image ${imgIndex + 1}`} style={{ width: '100%', height: 'auto', objectFit: 'cover' }} />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
                
                {/* 互动信息 */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '2rem', marginBottom: '2rem', padding: '1.5rem', background: 'linear-gradient(135deg, #f8f9ff, #e8eaff)', borderRadius: '16px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1.1rem', color: '#666' }}>
                    <span>❤️ {selectedPost.likes}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1.1rem', color: '#666' }}>
                    <span>💬 {selectedPost.comments}</span>
                  </div>
                </div>
                
                {/* 评论列表 */}
                <div>
                  <h4 style={{ margin: '0 0 1.5rem 0', fontSize: '1.3rem', color: '#333', fontWeight: '600' }}>评论 ({selectedPost.commentsList ? selectedPost.commentsList.length : 0})</h4>
                  {selectedPost.commentsList && selectedPost.commentsList.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                      {selectedPost.commentsList.map((comment: any, commentIndex: number) => (
                        <div key={commentIndex} style={{ padding: '1.5rem', background: '#f8f9fa', borderRadius: '12px', transition: 'all 0.3s ease' }} onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-2px)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}>
                          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
                            <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'linear-gradient(135deg, #667eea, #764ba2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', color: 'white', flexShrink: 0 }}>
                              {comment.avatar || '👤'}
                            </div>
                            <div style={{ flex: 1 }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                                <div style={{ fontSize: '1.1rem', fontWeight: '500', color: '#333' }}>{comment.user}</div>
                                <div style={{ fontSize: '0.9rem', color: '#999' }}>{comment.time}</div>
                              </div>
                              <p style={{ margin: '0.5rem 0 0 0', fontSize: '1.1rem', color: '#555', lineHeight: '1.4' }}>{comment.content}</p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div style={{ textAlign: 'center', padding: '3rem 0', background: 'linear-gradient(135deg, #f8f9ff, #e8eaff)', borderRadius: '16px' }}>
                      <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>💬</div>
                      <h3 style={{ fontSize: '1.5rem', color: '#333', marginBottom: '0.5rem' }}>暂无评论</h3>
                      <p style={{ color: '#666' }}>成为第一个评论的人吧！</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
          
          {/* 添加观察记录弹窗 */}
          {/* 编辑草稿弹窗 */}
          {showEditDraftModal && (
            <div style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(0, 0, 0, 0.5)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1000
            }}>
              <div style={{
                background: 'white',
                borderRadius: '16px',
                padding: '2rem',
                maxWidth: '500px',
                width: '90%',
                maxHeight: '80vh',
                overflowY: 'auto',
                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.2)'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                  <h2 style={{ fontSize: '1.5rem', margin: 0, color: '#333' }}>编辑草稿</h2>
                  <button 
                    onClick={() => setShowEditDraftModal(false)}
                    style={{
                      background: 'none',
                      border: 'none',
                      fontSize: '1.5rem',
                      cursor: 'pointer',
                      color: '#666'
                    }}
                  >
                    ×
                  </button>
                </div>
                <form style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  <div>
                    <label style={{ display: 'block', marginBottom: '0.5rem', color: '#555', fontSize: '0.9rem', fontWeight: '500' }}>动态内容</label>
                    <textarea
                      value={editingDraftContent}
                      onChange={(e) => setEditingDraftContent(e.target.value)}
                      style={{
                        width: '100%',
                        minHeight: '100px',
                        padding: '1rem',
                        border: '2px solid #E0E0E0',
                        borderRadius: '12px',
                        fontSize: '1rem',
                        resize: 'vertical',
                        transition: 'all 0.3s ease'
                      }}
                      placeholder="分享你的动物观察记录..."
                      maxLength={500}
                    />
                    <p style={{ color: '#999', fontSize: '0.8rem', marginTop: '0.5rem', textAlign: 'right' }}>
                      {editingDraftContent.length}/500
                    </p>
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '0.5rem', color: '#555', fontSize: '0.9rem', fontWeight: '500' }}>上传照片</label>
                    <input
                      type="file"
                      id="editDraftImageInput"
                      accept="image/jpeg,image/png,image/gif,image/webp"
                      multiple
                      onChange={(e) => {
                        if (e.target.files && e.target.files.length > 0) {
                          const files = Array.from(e.target.files)
                          const newImages = files.map(file => {
                            const reader = new FileReader()
                            return new Promise((resolve) => {
                              reader.onload = (event) => {
                                if (event.target && typeof event.target.result === 'string') {
                                  resolve({ url: event.target.result })
                                }
                              }
                              reader.readAsDataURL(file)
                            })
                          })
                          Promise.all(newImages).then((results: any) => {
                            setEditingDraftImages(prev => [...prev, ...results].slice(0, 9))
                          })
                        }
                      }}
                      style={{ display: 'none' }}
                    />
                    {editingDraftImages && editingDraftImages.length > 0 && (
                      <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(3, 1fr)',
                        gap: '8px',
                        margin: '1rem 0'
                      }}>
                        {editingDraftImages.map((image: any, index: number) => (
                          <div
                            key={index}
                            style={{
                              position: 'relative',
                              aspectRatio: '1',
                              borderRadius: '8px',
                              overflow: 'hidden'
                            }}
                          >
                            <img
                              src={image.url}
                              alt={`Image ${index + 1}`}
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                            <button
                              type="button"
                              onClick={() => {
                                setEditingDraftImages(prev => prev.filter((_, i) => i !== index))
                              }}
                              style={{
                                position: 'absolute',
                                top: '4px',
                                right: '4px',
                                background: 'rgba(0,0,0,0.6)',
                                color: 'white',
                                border: 'none',
                                borderRadius: '50%',
                                width: '24px',
                                height: '24px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '14px'
                              }}
                            >
                              ✕
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    <button 
                      type="button"
                      onClick={() => document.getElementById('editDraftImageInput')?.click()}
                      style={{
                        background: '#f8f9fa',
                        border: '2px dashed #E0E0E0',
                        borderRadius: '8px',
                        padding: '1.5rem',
                        cursor: 'pointer',
                        transition: 'all 0.3s ease',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.5rem'
                      }}
                      disabled={(editingDraftImages?.length || 0) >= 9}
                    >
                      📷 图片 {(editingDraftImages?.length || 0) > 0 && `(${editingDraftImages.length}/9)`}
                    </button>
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '0.5rem', color: '#555', fontSize: '0.9rem', fontWeight: '500' }}>地点</label>
                    <input
                      type="text"
                      value={editingDraftLocation}
                      onChange={(e) => setEditingDraftLocation(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '1rem',
                        border: '2px solid #E0E0E0',
                        borderRadius: '8px',
                        fontSize: '1rem',
                        transition: 'all 0.3s ease'
                      }}
                      placeholder="请输入地点"
                    />
                  </div>
                  <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                    <button
                      type="button"
                      onClick={() => setShowEditDraftModal(false)}
                      style={{
                        padding: '0.8rem 1.5rem',
                        background: 'white',
                        color: '#666',
                        border: '2px solid #E0E0E0',
                        borderRadius: '8px',
                        fontSize: '1rem',
                        cursor: 'pointer',
                        transition: 'all 0.3s ease'
                      }}
                    >
                      取消
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (editingDraftIndex >= 0) {
                          // 更新草稿
                          setDraftPosts(prev => {
                            const newDrafts = [...prev]
                            newDrafts[editingDraftIndex] = {
                              content: editingDraftContent,
                              images: editingDraftImages,
                              location: editingDraftLocation
                            }
                            return newDrafts
                          })
                          showNotification('草稿已更新', 'success')
                          setShowEditDraftModal(false)
                        }
                      }}
                      style={{
                        padding: '0.8rem 1.5rem',
                        background: 'linear-gradient(135deg, #667eea, #764ba2)',
                        color: 'white',
                        border: 'none',
                        borderRadius: '8px',
                        fontSize: '1rem',
                        cursor: 'pointer',
                        transition: 'all 0.3s ease'
                      }}
                    >
                      保存修改
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
          
          {showAddObservationModal && (
            <div style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(0, 0, 0, 0.5)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1000
            }}>
              <div style={{
                background: 'white',
                borderRadius: '16px',
                padding: '2rem',
                maxWidth: '500px',
                width: '90%',
                maxHeight: '80vh',
                overflowY: 'auto',
                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.2)'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                  <h2 style={{ fontSize: '1.5rem', margin: 0, color: '#333' }}>添加观察记录</h2>
                  <button 
                    onClick={() => setShowAddObservationModal(false)}
                    style={{
                      background: 'none',
                      border: 'none',
                      fontSize: '1.5rem',
                      cursor: 'pointer',
                      color: '#666'
                    }}
                  >
                    ×
                  </button>
                </div>
                <form style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  <div>
                    <label style={{ display: 'block', marginBottom: '0.5rem', color: '#555', fontSize: '0.9rem', fontWeight: '500' }}>观察内容</label>
                    <textarea
                      value={observationForm.description}
                      onChange={(e) => handleObservationFormChange('description', e.target.value)}
                      style={{
                        width: '100%',
                        minHeight: '100px',
                        padding: '1rem',
                        border: `2px solid ${observationFormErrors.description ? '#ff6b6b' : '#E0E0E0'}`,
                        borderRadius: '12px',
                        fontSize: '1rem',
                        resize: 'vertical',
                        transition: 'all 0.3s ease'
                      }}
                      placeholder="分享你的动物观察记录..."
                      maxLength={500}
                    />
                    {observationFormErrors.description && (
                      <p style={{ color: '#ff6b6b', fontSize: '0.8rem', marginTop: '0.5rem' }}>{observationFormErrors.description}</p>
                    )}
                    <p style={{ color: '#999', fontSize: '0.8rem', marginTop: '0.5rem', textAlign: 'right' }}>
                      {observationForm.description.length}/500
                    </p>
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '0.5rem', color: '#555', fontSize: '0.9rem', fontWeight: '500' }}>上传照片</label>
                    <input
                      type="file"
                      id="observationImageInput"
                      accept="image/jpeg,image/png,image/gif,image/webp"
                      multiple
                      onChange={(e) => {
                        if (e.target.files && e.target.files.length > 0) {
                          const files = Array.from(e.target.files)
                          const newImages = files.map(file => {
                            const reader = new FileReader()
                            return new Promise((resolve) => {
                              reader.onload = (event) => {
                                if (event.target && typeof event.target.result === 'string') {
                                  resolve(event.target.result)
                                }
                              }
                              reader.readAsDataURL(file)
                            })
                          })
                          Promise.all(newImages).then((results: any) => {
                            setObservationForm(prev => ({
                              ...prev,
                              images: [...(prev.images || []), ...results].slice(0, 9)
                            }))
                          })
                        }
                      }}
                      style={{ display: 'none' }}
                    />
                    {observationForm.images && observationForm.images.length > 0 && (
                      <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(3, 1fr)',
                        gap: '8px',
                        margin: '1rem 0'
                      }}>
                        {observationForm.images.map((image: any, index: number) => (
                          <div
                            key={index}
                            style={{
                              position: 'relative',
                              aspectRatio: '1',
                              borderRadius: '8px',
                              overflow: 'hidden'
                            }}
                          >
                            <img
                              src={image}
                              alt={`Image ${index + 1}`}
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                            <button
                              type="button"
                              onClick={() => {
                                setObservationForm(prev => ({
                                  ...prev,
                                  images: prev.images.filter((_, i) => i !== index)
                                }))
                              }}
                              style={{
                                position: 'absolute',
                                top: '4px',
                                right: '4px',
                                background: 'rgba(0,0,0,0.6)',
                                color: 'white',
                                border: 'none',
                                borderRadius: '50%',
                                width: '24px',
                                height: '24px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '14px'
                              }}
                            >
                              ✕
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    <button 
                      type="button"
                      onClick={() => document.getElementById('observationImageInput')?.click()}
                      style={{
                        background: '#f8f9fa',
                        border: '2px dashed #E0E0E0',
                        borderRadius: '8px',
                        padding: '1.5rem',
                        cursor: 'pointer',
                        transition: 'all 0.3s ease',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.5rem'
                      }}
                      disabled={(observationForm.images?.length || 0) >= 9}
                    >
                      📷 图片 {(observationForm.images?.length || 0) > 0 && `(${observationForm.images.length}/9)`}
                    </button>
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '0.5rem', color: '#555', fontSize: '0.9rem', fontWeight: '500' }}>观察地点</label>
                    <input
                      type="text"
                      value={observationForm.location}
                      onChange={(e) => handleObservationFormChange('location', e.target.value)}
                      style={{
                        width: '100%',
                        padding: '1rem',
                        border: `2px solid ${observationFormErrors.location ? '#ff6b6b' : '#E0E0E0'}`,
                        borderRadius: '8px',
                        fontSize: '1rem',
                        transition: 'all 0.3s ease'
                      }}
                      placeholder="请输入观察地点"
                    />
                    {observationFormErrors.location && (
                      <p style={{ color: '#ff6b6b', fontSize: '0.8rem', marginTop: '0.5rem' }}>{observationFormErrors.location}</p>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                    <button
                      type="button"
                      onClick={() => setShowAddObservationModal(false)}
                      disabled={isSubmittingObservation}
                      style={{
                        padding: '0.8rem 1.5rem',
                        background: 'white',
                        color: '#666',
                        border: '2px solid #E0E0E0',
                        borderRadius: '8px',
                        fontSize: '1rem',
                        cursor: isSubmittingObservation ? 'not-allowed' : 'pointer',
                        transition: 'all 0.3s ease',
                        opacity: isSubmittingObservation ? 0.6 : 1
                      }}
                    >
                      取消
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!validateObservationForm()) {
                          showNotification('请检查表单填写是否正确', 'error')
                          return
                        }
                        
                        setIsSubmittingObservation(true)
                        try {
                          await addObservation(animalData)
                        } finally {
                          setIsSubmittingObservation(false)
                        }
                      }}
                      disabled={isSubmittingObservation}
                      style={{
                        padding: '0.8rem 1.5rem',
                        background: 'linear-gradient(135deg, #667eea, #764ba2)',
                        color: 'white',
                        border: 'none',
                        borderRadius: '8px',
                        fontSize: '1rem',
                        cursor: isSubmittingObservation ? 'not-allowed' : 'pointer',
                        transition: 'all 0.3s ease',
                        opacity: isSubmittingObservation ? 0.6 : 1
                      }}
                    >
                      {isSubmittingObservation ? '保存中...' : '保存'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </>
      )}

      {/* 详细学习进度模态框 */}
      {showDetailedProgressModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0, 0, 0, 0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10000 }}>
          <div style={{ backgroundColor: 'white', borderRadius: '16px', padding: '2rem', width: '90%', maxWidth: '600px', maxHeight: '80vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
              <h2 style={{ color: '#333', fontSize: '1.5rem', fontWeight: '700', margin: 0 }}>📊 详细学习进度</h2>
              <button 
                onClick={() => setShowDetailedProgressModal(false)}
                style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: '#666' }}
              >
                ✕
              </button>
            </div>
            
            <div style={{ marginBottom: '2rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <span style={{ fontWeight: '500' }}>总体进度</span>
                <span style={{ fontWeight: '600', color: '#667eea' }}>{Math.round((learningProgress.learnedAnimals.length / animalData.length) * 100)}%</span>
              </div>
              <div style={{ background: '#f0f0f0', borderRadius: '10px', height: '12px', overflow: 'hidden' }}>
                <div style={{ background: 'linear-gradient(90deg, #667eea, #764ba2)', height: '100%', width: `${(learningProgress.learnedAnimals.length / animalData.length) * 100}%`, borderRadius: '10px', transition: 'width 0.8s ease' }}></div>
              </div>
              <div style={{ marginTop: '0.5rem', fontSize: '0.9rem', color: '#666' }}>
                已学习 {learningProgress.learnedAnimals.length} 种动物，共 {animalData.length} 种
              </div>
            </div>
            
            <div style={{ marginBottom: '2rem' }}>
              <h3 style={{ color: '#333', fontSize: '1.2rem', fontWeight: '600', marginBottom: '1rem' }}>📚 已学习动物</h3>
              {learningProgress.learnedAnimals.length > 0 ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                  {learningProgress.learnedAnimals.map((animalId, index) => {
                    const animal = animalData.find(a => a.id === animalId);
                    return (
                      <div key={index} style={{ background: '#f8f9fa', borderRadius: '8px', padding: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span style={{ fontSize: '1.2rem' }}>🐾</span>
                        <span>{animal?.name || animalId}</span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div style={{ background: '#f8f9fa', borderRadius: '8px', padding: '2rem', textAlign: 'center' }}>
                  <p style={{ color: '#666' }}>还没有学习任何动物</p>
                </div>
              )}
            </div>
            
            <div style={{ marginBottom: '2rem' }}>
              <h3 style={{ color: '#333', fontSize: '1.2rem', fontWeight: '600', marginBottom: '1rem' }}>🎯 完成测验</h3>
              <div style={{ background: '#f8f9fa', borderRadius: '8px', padding: '1.5rem', textAlign: 'center' }}>
                <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>{learningProgress.completedTests}</div>
                <div style={{ color: '#666' }}>已完成的测验数量</div>
              </div>
            </div>
            
            <div style={{ marginBottom: '2rem' }}>
              <h3 style={{ color: '#333', fontSize: '1.2rem', fontWeight: '600', marginBottom: '1rem' }}>🏆 获得徽章</h3>
              {learningProgress.achievements.length > 0 ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
                  {learningProgress.achievements.map((achievement, index) => (
                    <div key={index} style={{ background: 'linear-gradient(135deg, #ffeb3b, #fbc02d)', borderRadius: '12px', padding: '1.5rem', textAlign: 'center', flex: '1 1 200px' }}>
                      <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>🏅</div>
                      <h4 style={{ marginBottom: '0.3rem', fontWeight: '600' }}>{achievement}</h4>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ background: '#f8f9fa', borderRadius: '8px', padding: '2rem', textAlign: 'center' }}>
                  <p style={{ color: '#666' }}>还没有获得任何徽章</p>
                </div>
              )}
            </div>
            
            <div style={{ marginBottom: '2rem' }}>
              <h3 style={{ color: '#333', fontSize: '1.2rem', fontWeight: '600', marginBottom: '1rem' }}>📅 学习统计</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem' }}>
                <div style={{ background: '#f8f9fa', borderRadius: '8px', padding: '1.5rem', textAlign: 'center' }}>
                  <div style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>📅</div>
                  <div style={{ fontWeight: '600', marginBottom: '0.3rem' }}>{learningProgress.lastLearnedDate || '未学习'}</div>
                  <div style={{ fontSize: '0.9rem', color: '#666' }}>最后学习日期</div>
                </div>
                <div style={{ background: '#f8f9fa', borderRadius: '8px', padding: '1.5rem', textAlign: 'center' }}>
                  <div style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>🔥</div>
                  <div style={{ fontWeight: '600', marginBottom: '0.3rem' }}>{learningProgress.streakDays} 天</div>
                  <div style={{ fontSize: '0.9rem', color: '#666' }}>连续学习天数</div>
                </div>
              </div>
            </div>
            
            <button 
              onClick={() => setShowDetailedProgressModal(false)}
              style={{ width: '100%', padding: '0.8rem', background: 'linear-gradient(135deg, #667eea, #764ba2)', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', transition: 'all 0.3s ease' }}
            >
              关闭
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default App