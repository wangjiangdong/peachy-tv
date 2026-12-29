const BASE_URL = import.meta.env?.BASE_URL || '/';

export const GENRE_CATEGORIES = [
  '动作片',
  '喜剧片',
  '爱情片',
  '科幻片',
  '恐怖片',
  '惊悚片',
  '犯罪片',
  '战争片',
  '剧情片',
  '悬疑片',
  '古装片',
  '历史片',
  '武侠片',
  '传记片',
  '音乐片',
  '动画片',
  '纪录片',
  '综艺片',
  '儿童片',
];

export const REGION_CATEGORIES = ['国产剧', '韩剧', '日剧', '美剧', '英剧', '其他'];

// 旧地区标签与接口常见地区写法统一归并到五大地区 + 其他
const REGION_ALIAS_MAP = {
  国产剧: '国产剧',
  大陆剧: '国产剧',
  内地剧: '国产剧',
  华语剧: '国产剧',
  中国剧: '国产剧',
  韩剧: '韩剧',
  韩国剧: '韩剧',
  日剧: '日剧',
  日本剧: '日剧',
  美剧: '美剧',
  美国剧: '美剧',
  英剧: '英剧',
  英国剧: '英剧',
  泰剧: '其他',
  泰国剧: '其他',
  马泰剧: '其他',
  印度剧: '其他',
  越南剧: '其他',
  法国剧: '其他',
  法剧: '其他',
  德国剧: '其他',
  德剧: '其他',
  意大利剧: '其他',
  西班牙剧: '其他',
  俄罗斯剧: '其他',
  苏联剧: '其他',
  加拿大剧: '其他',
  澳大利亚剧: '其他',
  澳洲剧: '其他',
  巴西剧: '其他',
  新加坡剧: '其他',
  港台剧: '其他',
  香港剧: '其他',
  台湾剧: '其他',
  港剧: '其他',
  台剧: '其他',
  海外剧: '其他',
  欧美剧: '其他',
  其他: '其他',
};

export function isRegionLabel(label) {
  return Object.prototype.hasOwnProperty.call(REGION_ALIAS_MAP, String(label ?? '').trim());
}

export function normalizeRegionLabel(label) {
  const value = String(label ?? '').trim();
  if (!value) return '其他';
  if (REGION_ALIAS_MAP[value]) return REGION_ALIAS_MAP[value];
  if (REGION_CATEGORIES.includes(value)) return value;
  return '其他';
}

export const ALL_CATEGORY_LABELS = [...GENRE_CATEGORIES, ...REGION_CATEGORIES];

export const REGION_TABS = [
  {
    key: 'kr',
    label: '韩国剧',
    short: '韩剧',
    kicker: 'K-DRAMA',
    title: '韩国偶像剧场',
    lead: '甜宠、青春与舞台，今天也为心动营业。',
    gridTitle: '猜你喜欢',
    gridLead: '继续向下滑，为你送上新的韩剧',
    emptyText: '这一栏的韩剧已经全部加载完啦',
  },
  {
    key: 'cn',
    label: '中国剧',
    short: '国产剧',
    kicker: 'C-DRAMA',
    title: '华语好剧精选',
    lead: '古装、武侠与人间烟火，慢慢看一部好故事。',
    gridTitle: '为你精选',
    gridLead: '向下滑动，发现更多华语好剧',
    emptyText: '这一栏的华语好剧已经全部加载完啦',
  },
  {
    key: 'jp',
    label: '日本剧',
    short: '日剧',
    kicker: 'J-DRAMA',
    title: '日系治愈剧场',
    lead: '纯爱、推理与深夜食堂，把生活过成一首小诗。',
    gridTitle: '更多日剧',
    gridLead: '继续向下滑，遇见下一部治愈日剧',
    emptyText: '这一栏的日剧已经全部加载完啦',
  },
];

// 每条数据：[剧名, 英文副标题, 分类标签, 年份, 集数, 评分, 封面母题, 封面色板, 氛围词, 简介]
const KR_RAW = [
  ['春日来信', 'SPRING LETTERS', ['爱情片', '剧情片'], 2026, 16, 9.2, 'heart', 0, ['甜宠', '校园', '治愈'], '转学生林初夏在旧书里发现一封没有寄出的情书，循着信里的樱花线索，她找到了那个总在图书馆靠窗位置的少年。'],
  ['星光落在你肩上', 'STARLIGHT ON YOU', ['爱情片', '音乐片'], 2026, 16, 9.4, 'star', 1, ['偶像', '乐队', '心动'], '过气偶像练习生与天才作曲系少女被迫组成限定搭档，在一场偶像选秀里重新找回舞台与心跳。'],
  ['首尔恋爱信号', 'SEOUL LOVE SIGNAL', ['爱情片', '喜剧片'], 2025, 16, 9.0, 'city', 7, ['甜宠', '都市', '欢喜冤家'], '恋爱综艺制作人遇上毒舌收视率分析师，两人在直播间里斗嘴，却在深夜的汉江边悄悄动了心。'],
  ['月光便利店', 'MOONLIGHT STORE', ['爱情片', '剧情片'], 2025, 12, 9.1, 'moon', 2, ['治愈', '奇幻', '深夜'], '只在午夜营业的便利店，能替客人保管一段不想忘记的记忆。新来的夜班店员，偏偏没有过去。'],
  ['心动练习生', 'HEARTBEAT TRAINEE', ['爱情片', '喜剧片', '音乐片'], 2026, 16, 8.9, 'vinyl', 0, ['偶像', '选秀', '青春'], '五个性格迥异的练习生被塞进同一间宿舍，从抢浴室到站上初舞台，他们的青春只有一次出道机会。'],
  ['初夏便利店', 'SUMMER AT THE MART', ['爱情片', '喜剧片'], 2025, 12, 8.8, 'bloom', 3, ['校园', '甜宠', '夏日'], '高考后的漫长暑假，她在家门口的便利店打工，每天最期待的事，是那个总买两瓶草莓牛奶的男生。'],
  ['雾色心动', 'LOVE IN THE MIST', ['爱情片', '悬疑片'], 2026, 12, 9.0, 'mountain', 9, ['氛围', '治愈', '反转'], '海边小镇连续起雾的第七天，民宿老板接待了一位没有行李的客人，他好像认识这里每一个人。'],
  ['偷心营业中', 'STEALING HEARTS', ['爱情片', '喜剧片', '犯罪片'], 2025, 12, 8.7, 'frame', 4, ['欢喜冤家', '轻喜'], '专偷名画的怪盗误闯一场豪门订婚宴，却被临时扮成女伴的保险调查员反将一军。'],
  ['冬天的第一场雪', 'FIRST SNOW', ['爱情片', '剧情片'], 2025, 16, 9.3, 'mountain', 1, ['初雪', '重逢', '治愈'], '约定在初雪那天见面的两个人，因为一场误会错过了七年。今年的第一片雪落下时，他们在地铁站擦肩而过。'],
  ['玫瑰与白衬衫', 'ROSE & WHITE SHIRT', ['爱情片', '剧情片'], 2026, 16, 9.0, 'bloom', 0, ['暗恋', '都市', '氛围'], '花店老板娘每天都会收到一束没有署名的白玫瑰，送花的小哥，总是穿着洗得发白的白衬衫。'],
  ['你好，同桌', 'HELLO, DESKMATE', ['爱情片', '喜剧片'], 2025, 16, 8.9, 'plane', 3, ['校园', '青春', '甜宠'], '学霸和学渣成为同桌的第一天，就立下了“互不干涉”条约。可青春里的喜欢，从来不讲道理。'],
  ['恋爱倒计时', '99 DAYS TO LOVE', ['爱情片', '喜剧片'], 2026, 12, 8.8, 'heart', 8, ['契约', '都市', '甜宠'], '为了应付家里安排的相亲，两个互看不顺眼的邻居签下99天恋爱合约，结果第3天就有人先破了功。'],
  ['云端之上', 'ABOVE THE CLOUDS', ['爱情片', '剧情片'], 2026, 16, 9.1, 'plane', 1, ['职场', '治愈', '梦想'], '被停飞的年轻机长与害怕坐飞机的气象研究员，在一趟颠簸的航班上相遇，也在云层之上找到了各自的答案。'],
  ['夏日心动频率', 'SUMMER FREQUENCY', ['爱情片', '音乐片'], 2025, 12, 8.8, 'vinyl', 4, ['校园', '乐队', '青春'], '校园广播站的暑假值班表上，只有她和他的名字。每天黄昏，他们通过点歌匿名交换心事。'],
  ['偶像的隐藏室友', 'IDOL NEXT DOOR', ['爱情片', '喜剧片'], 2026, 16, 8.9, 'frame', 2, ['偶像', '同居', '甜宠'], '为了省钱合租的女生发现，新室友竟然是刚解散男团的顶流偶像，而她的手机里还存着他出道前的黑历史。'],
  ['首尔夜未眠', 'SEOUL NEVER SLEEPS', ['爱情片', '剧情片'], 2025, 16, 9.1, 'city', 10, ['都市', '深夜', '治愈'], '深夜电台主播每天都会接到同一个无声来电。直到有一天，电话那头的男人说：“我就在你楼下。”'],
  ['逆光告白', 'CONFESSION IN BACKLIGHT', ['爱情片', '剧情片'], 2026, 16, 9.0, 'star', 5, ['暗恋', '摄影', '青春'], '摄影社的少年镜头里永远只有同一个女孩，可他不知道，自己的每张照片都被她偷偷洗了两份。'],
  ['心跳同频', 'SAME HEARTBEAT', ['爱情片', '喜剧片'], 2025, 16, 8.9, 'heart', 9, ['偶像', '甜宠', '职场'], '新来的经纪人接手了一个“问题男团”，却发现团里最难搞的队长，是自己高中时拒绝过的同桌。'],
  ['秘密花园的访客', 'VISITOR IN THE GARDEN', ['爱情片', '悬疑片'], 2026, 12, 9.0, 'bloom', 11, ['古宅', '治愈', '轻悬疑'], '她继承了外婆留下的老宅，每到夜里，花园里就会出现一个浇花的陌生男人。他说，他在等一个人六十年了。'],
  ['咖啡与初雪', 'COFFEE & FIRST SNOW', ['爱情片', '剧情片'], 2025, 12, 8.8, 'moon', 6, ['冬日', '治愈', '慢热'], '巷口咖啡店只在下雪天营业，老板说，他在等一个十年前点了两杯热美式却只来了一个人的客人。'],
  ['时间邮局', 'THE TIME POST OFFICE', ['爱情片', '科幻片', '剧情片'], 2026, 16, 9.2, 'star', 2, ['奇幻', '治愈', '穿越'], '街角那家邮局可以寄信给一年后的自己。新来的邮差在整理旧信时，读到了自己写给初恋的告别信。'],
  ['校园大作战', 'CAMPUS SHOWDOWN', ['喜剧片', '动作片'], 2025, 12, 8.5, 'plane', 6, ['校园', '热血', '搞笑'], '跆拳道社和街舞社为了争夺社团活动室，约定来一场堂堂正正的“校园大作战”，结果全校都跟着沸腾了。'],
  ['江南美人计划', 'GANGNAM GLOW-UP', ['喜剧片', '爱情片'], 2026, 16, 8.7, 'frame', 0, ['改造', '都市', '甜宠'], '不懂穿搭的程序员被闺蜜拉去参加素人改造综艺，造型师顾问偏偏是那个被她黑了游戏账号的毒舌设计师。'],
  ['王宫里的月亮', 'MOON IN THE PALACE', ['古装片', '历史片', '爱情片'], 2026, 20, 9.2, 'gate', 10, ['古装', '宿命', '权谋'], '朝鲜时代，一名背负家族秘密的宫女与世子李晞在月下相遇。王宫的钟声每响一次，他们的命运就更近一步。'],
  ['复仇者的华尔兹', 'WALTZ OF VENGEANCE', ['犯罪片', '惊悚片', '悬疑片'], 2026, 16, 9.1, 'frame', 10, ['复仇', '财阀', '反转'], '十四年前灭门惨案唯一的幸存者，以钢琴教师的身份回到仇人的豪宅。每一首华尔兹，都是一步精心计算的棋。'],
  ['幽灵直播', 'GHOST ON AIR', ['恐怖片', '惊悚片', '悬疑片'], 2025, 12, 8.6, 'moon', 10, ['惊悚', '直播', '校园'], '为了涨粉，四个大学生闯进废弃校舍做深夜探险直播，弹幕里却不断出现一个不属于他们之中任何人的ID。'],
  ['代号：夜莺', 'CODE: NIGHTINGALE', ['动作片', '犯罪片', '惊悚片'], 2026, 16, 8.9, 'city', 11, ['谍战', '爽剧', '反转'], '白天是花店老板，夜里是国情院秘密特工。她的新任务，是接近那个每天来买一束桔梗花的检察官。'],
  ['我们的二十岁', 'OUR TWENTIES', ['剧情片', '爱情片', '喜剧片'], 2025, 16, 9.0, 'wave', 3, ['青春', '群像', '成长'], '五个合租在首尔屋塔房的年轻人，在二十岁的尾巴上，一边被生活推着往前，一边笨拙地守护着彼此的梦想。'],
  ['偶像运动会', 'IDOL OLYMPICS', ['综艺片', '音乐片', '喜剧片'], 2026, 12, 8.7, 'star', 4, ['综艺', '偶像', '爆笑'], '八支新人偶像团体入住合宿屋，通过舞台、体能和默契挑战争夺“年度新人王”，笑点和名场面齐飞。'],
  ['海边的邮差', 'THE SEASIDE POSTMAN', ['剧情片', '爱情片'], 2025, 12, 9.0, 'wave', 6, ['治愈', '海岛', '慢节奏'], '被大城市伤透心的设计师回到故乡小岛，遇见每天骑着单车送信的邮差，和那些被海风吹了多年的旧信件。'],
  ['深夜食堂的秘密', 'SECRETS OF THE NIGHT DINER', ['剧情片', '悬疑片'], 2026, 12, 8.8, 'moon', 4, ['美食', '治愈', '群像'], '巷子深处的小食堂只在深夜开门，每位客人都有一道忘不掉的菜，而老板似乎知道所有人的故事。'],
  ['明天见，初恋', 'SEE YOU TOMORROW, FIRST LOVE', ['爱情片', '科幻片', '剧情片'], 2026, 16, 9.2, 'star', 7, ['时间循环', '甜宠', '烧脑'], '她被困在告白失败的那一天，无论怎么重来，那个男孩都会在傍晚六点消失。唯一的线索，是他口袋里的一张旧车票。'],
];

const CN_RAW = [
  ['长安月照归人', "MOON OVER CHANG'AN", ['古装片', '历史片', '悬疑片'], 2026, 36, 9.3, 'gate', 10, ['古都', '探案', '宿命'], '大唐上元灯节，女仵作沈昭与金吾卫校尉在十二个时辰内追查一桩牵动整座长安城的谜案。'],
  ['山河剑心', 'SWORD OF THE HIGHLANDS', ['武侠片', '古装片', '动作片'], 2026, 40, 9.2, 'mountain', 11, ['江湖', '侠义', '群像'], '少年剑客奉师命下山送一柄断剑，却在途中卷入江湖三大世家的旧怨与新局。'],
  ['锦绣长歌', 'SONG OF SPLENDOR', ['古装片', '爱情片', '剧情片'], 2025, 46, 8.9, 'bloom', 0, ['古装', '成长', '爱情'], '江南织坊的孤女凭借一手绝妙绣艺进入宫廷，在风云变幻的朝堂上，绣出了自己的锦绣人生。'],
  ['逆风出拳', 'AGAINST THE WIND', ['动作片', '剧情片'], 2026, 24, 8.8, 'city', 4, ['热血', '格斗', '逆袭'], '退役拳王在旧城区开了一家濒临倒闭的拳馆，带着几个不被看好的少年，重新站上擂台。'],
  ['深海回响', 'ECHOES FROM THE DEEP', ['科幻片', '悬疑片', '剧情片'], 2026, 24, 9.0, 'wave', 10, ['深海', '科幻', '硬核'], '深海科考站失联七天后，唯一的幸存者浮出水面，她带回来的录音里，却有自己的声音在倒数。'],
  ['梧桐巷的夏天', 'SUMMER IN PLANE-TREE LANE', ['剧情片', '喜剧片', '儿童片'], 2025, 30, 9.0, 'plane', 3, ['生活', '群像', '温情'], '九十年代的老巷子里，五个孩子和他们的父母，在鸡毛蒜皮里把日子过成了诗。'],
  ['追光的人', 'CHASING LIGHT', ['纪录片', '传记片'], 2025, 8, 9.2, 'frame', 5, ['纪实', '人文', '治愈'], '镜头跟随六位普通劳动者，记录他们在城市角落里的热爱、坚持与微光。'],
  ['风起南都', 'WIND OVER THE SOUTH', ['古装片', '武侠片', '悬疑片'], 2026, 36, 9.0, 'gate', 11, ['江湖', '权谋', '探案'], '南都一夜之间连失三件贡品，小捕快与神秘琴师循着一枚铜钱，闯进了精心布置十年的局。'],
  ['我的音乐同桌', 'MY MUSIC DESKMATE', ['音乐片', '爱情片', '喜剧片'], 2025, 24, 8.7, 'vinyl', 1, ['校园', '乐队', '青春'], '为了保住即将被解散的校园乐队，五音不全的学霸被迫成了主唱，而吉他手是全校最冷的那个男生。'],
  ['熊猫小队', 'PANDA SQUAD', ['动画片', '儿童片', '喜剧片'], 2026, 26, 8.9, 'bloom', 3, ['萌系', '冒险', '合家欢'], '四只性格迥异的小熊猫组成森林守护队，每天解决一个啼笑皆非的小麻烦，也守护着整片竹林的快乐。'],
  ['人间烟火处', 'WHERE LIFE GLOWS', ['剧情片', '历史片', '传记片'], 2025, 32, 9.1, 'city', 4, ['年代', '创业', '群像'], '八十年代末，三个年轻人带着全部积蓄南下闯荡，在时代浪潮里写下一段热气腾腾的创业史。'],
  ['云端谜案', 'THE CLOUD MYSTERY', ['悬疑片', '犯罪片', '剧情片'], 2026, 24, 8.9, 'moon', 6, ['刑侦', '烧脑', '反转'], '一架航班落地后，所有乘客的记忆都出现了相同的空白十分钟，刑警与心理学家联手还原真相。'],
  ['周末大玩家', 'WEEKEND PLAYERS', ['综艺片', '喜剧片'], 2026, 12, 8.6, 'star', 5, ['综艺', '游戏', '爆笑'], '明星嘉宾在陌生城市里靠“打工”赚取路费，完成一场没有剧本、随时可能翻车的周末冒险。'],
  ['烽火芳华', 'BLOOMS IN THE WAR', ['战争片', '历史片', '剧情片'], 2026, 36, 9.0, 'mountain', 8, ['年代', '群像', '青春'], '1938年，一群女学生随校西迁，在炮火中守护着一箱古籍和彼此的青春，也把微光带到了大后方。'],
];

const JP_RAW = [
  ['樱花坂的约定', 'PROMISE ON SAKURA HILL', ['爱情片', '剧情片'], 2026, 12, 9.2, 'bloom', 0, ['纯爱', '治愈', '校园'], '转学少女与神社少年约定，等樱花坂的百年樱树再次盛开，就一起去看海。'],
  ['深夜拉面店', 'MIDNIGHT RAMEN', ['剧情片', '喜剧片'], 2025, 12, 9.0, 'moon', 4, ['美食', '治愈', '群像'], '只在凌晨营业的拉面店，老板从不问客人的名字，只问一句：“今天，想吃什么味道？”'],
  ['东京恋爱手账', 'TOKYO LOVE DIARY', ['爱情片', '喜剧片'], 2026, 12, 8.9, 'city', 7, ['都市', '甜宠', '职场'], '一本遗落地铁的手账，让出版社编辑和冷淡的建筑师开始了一场只靠留言的纸上恋爱。'],
  ['夏日烟花与你', 'FIREWORKS WITH YOU', ['爱情片', '剧情片'], 2025, 12, 9.1, 'star', 9, ['夏日', '青春', '遗憾'], '花火大会的前夜，她收到一张十年前的旧照片，照片背面写着：今年，一起去看烟花吧。'],
  ['最后的浪人', 'THE LAST RONIN', ['古装片', '动作片', '历史片'], 2026, 12, 9.0, 'gate', 10, ['时代剧', '武士', '宿命'], '幕府末年，失去主人的浪人带着一把不能出鞘的刀，护送敌对家族的小姐穿过风雪交界的关口。'],
  ['妖怪小镇', 'YOKAI TOWN', ['动画片', '儿童片', '喜剧片'], 2026, 24, 9.0, 'star', 3, ['奇幻', '治愈', '萌系'], '暑假搬来山里小镇的少年，发现邻居们一到傍晚就会露出尾巴和角，而镇长是一只爱打瞌睡的猫又。'],
  ['午夜怪谈电台', 'MIDNIGHT GHOST RADIO', ['恐怖片', '惊悚片', '悬疑片'], 2025, 12, 8.8, 'moon', 10, ['恐怖', '都市传说', '反转'], '深夜电台的听众热线，每期都会接到同一个女人打来的电话。她说，她住在这栋楼的下一层。'],
  ['名侦探的暑假', 'SUMMER OF THE DETECTIVE', ['悬疑片', '犯罪片', '喜剧片'], 2026, 12, 9.0, 'frame', 5, ['推理', '校园', '轻喜'], '推理社的四个高中生被困在台风天的补习楼里，而楼道里真的发生了一起“不可能犯罪”。'],
  ['海边的食堂', 'DINER BY THE SEA', ['剧情片', '爱情片'], 2025, 12, 8.9, 'wave', 6, ['美食', '治愈', '海边'], '镰仓海边的小食堂，每天只做十份定食。来吃饭的人，都带着一个关于夏天的故事。'],
  ['平行世界的我', 'ME IN A PARALLEL WORLD', ['科幻片', '爱情片', '剧情片'], 2026, 12, 9.2, 'star', 1, ['科幻', '纯爱', '烧脑'], '她每天醒来都会进入一个略微不同的世界，而每个世界里，都有同一个人对她说：“我们又见面了。”'],
  ['偶像练习日记', 'IDOL TRAINEE DIARY', ['喜剧片', '音乐片', '剧情片'], 2025, 12, 8.8, 'vinyl', 0, ['偶像', '青春', '搞笑'], '三个毫无默契的素人被选中组成限定偶像团，第一次合宿就把练习室跳成了灾难现场。'],
  ['雪国来信', 'LETTER FROM THE SNOW COUNTRY', ['爱情片', '剧情片'], 2026, 12, 9.0, 'mountain', 1, ['冬日', '纯爱', '慢热'], '雪国小站的站长每天都会替一位老人寄出一封没有地址的信，直到某个冬天，收信人真的出现了。'],
  ['地球的呼吸', 'BREATH OF EARTH', ['纪录片'], 2026, 6, 9.3, 'wave', 3, ['自然', '治愈', '纪实'], '从北海道流冰到冲绳珊瑚海，摄制组用四季的镜头，记录这片岛屿与海洋共同的呼吸。'],
  ['青春甲子园', 'ROAD TO KOSHIREN', ['剧情片', '喜剧片'], 2025, 12, 8.8, 'plane', 4, ['热血', '校园', '运动'], '只剩九个人的棒球部，经理是个从没摸过球杆的转学生，而他们的目标是——先赢一场再说。'],
];

const OTHER_RAW = [
  ['星际漫游者', 'STAR WANDERERS', ['美剧', '美国剧', '科幻片', '动作片', '惊悚片'], 2026, 10, 9.0, 'star', 10, ['太空', '冒险', '史诗'], '一支国际救援队穿越虫洞，寻找失踪的殖民舰队，却发现宇宙尽头藏着另一个自己。'],
  ['曼哈顿迷案', 'MANHATTAN NOIR', ['美剧', '美国剧', '犯罪片', '悬疑片', '剧情片'], 2025, 8, 9.1, 'city', 11, ['犯罪', '推理', '暗黑'], '纽约警探追查一连串模仿旧案的谋杀，线索却指向二十年前被掩埋的警局秘密。'],
  ['天才保姆日记', 'THE NANNY DIARIES', ['美剧', '美国剧', '喜剧片', '儿童片', '剧情片'], 2025, 12, 8.7, 'frame', 5, ['家庭', '轻喜', '温情'], '破产的音乐学院高材生误打误撞成了豪门三兄妹的保姆，从此每天都是灾难与治愈并存。'],
  ['雾都谜案', 'MYSTERIES OF THE FOG CITY', ['英国剧', '悬疑片', '犯罪片', '剧情片'], 2025, 6, 9.2, 'city', 9, ['英伦', '推理', '复古'], '维多利亚时代的伦敦，一位报社打字员与落魄律师联手，揭开上流社会连环失踪案。'],
  ['王冠与旧信', 'CROWN & LETTERS', ['英国剧', '历史片', '剧情片', '传记片'], 2026, 8, 9.1, 'gate', 10, ['宫廷', '历史', '传记'], '二战前夕，王室档案管理员在一封封旧信里，拼出一段被官方抹去的真实历史。'],
  ['曼谷心动法则', 'BANGKOK LOVE RULES', ['泰剧', '爱情片', '喜剧片'], 2026, 14, 8.8, 'city', 7, ['甜宠', '都市', '轻喜'], '曼谷广告公司的两位创意总监是死对头，却被客户指定必须一起完成年度恋爱企划。'],
  ['湄南河之夜', 'NIGHT ON THE CHAO PHRAYA', ['泰剧', '恐怖片', '惊悚片', '悬疑片'], 2025, 12, 8.6, 'wave', 10, ['民俗', '惊悚', '反转'], '湄南河畔的老宅每到午夜就会亮起灯，新搬来的女孩发现，邻居们都在隐瞒同一个名字。'],
  ['孟买的鼓点', 'BEATS OF MUMBAI', ['印度剧', '音乐片', '爱情片', '剧情片'], 2026, 10, 9.0, 'vinyl', 4, ['歌舞', '梦想', '爱情'], '孟买街头鼓手与豪门千金在一场婚礼乐队选拔中相遇，用节奏打破阶层的墙。'],
  ['恒河谜踪', 'TRACE ON THE GANGES', ['印度剧', '悬疑片', '犯罪片', '动作片'], 2025, 8, 8.8, 'wave', 11, ['探案', '动作', '异域'], '退休警探在恒河岸边发现一具带着自己旧警徽的浮尸，被迫重启尘封十年的案件。'],
  ['河内之夏', 'SUMMER IN HANOI', ['越南剧', '爱情片', '剧情片'], 2025, 12, 8.7, 'bloom', 3, ['青春', '治愈', '异域'], '法国归来的摄影师在河内老城区租下一间法式小楼，与楼下的咖啡店老板度过了一个漫长夏天。'],
  ['西贡往事', 'SAIGON STORIES', ['越南剧', '历史片', '剧情片', '战争片'], 2026, 16, 8.9, 'gate', 4, ['年代', '家族', '群像'], '三代人的命运交错在一栋西贡老洋楼里，时代的风雨吹过，留下关于爱与选择的回声。'],
  ['塞纳河的第七封信', 'THE SEVENTH LETTER', ['法国剧', '爱情片', '悬疑片', '剧情片'], 2026, 8, 9.0, 'moon', 2, ['浪漫', '文艺', '慢热'], '旧书商在塞纳河畔的二手书里发现六封情书，而第七封的收件人，写的是她的名字。'],
  ['普罗旺斯的慢时光', 'SLOW DAYS IN PROVENCE', ['法国剧', '剧情片', '喜剧片'], 2025, 10, 8.8, 'bloom', 3, ['田园', '治愈', '慢生活'], '巴黎投行精英辞职去普罗旺斯继承一座薰衣草农场，结果发现唯一的员工是一头脾气很差的驴。'],
  ['柏林暗号', 'BERLIN CIPHER', ['德国剧', '惊悚片', '悬疑片', '犯罪片'], 2025, 8, 9.0, 'city', 11, ['谍战', '冷峻', '烧脑'], '柏林墙倒塌前夜，一名东德翻译发现自己整理的每一份档案，都在预言第二天要发生的事。'],
  ['黑森林童话', 'TALES OF THE BLACK FOREST', ['德国剧', '儿童片', '动画片', '喜剧片'], 2026, 10, 8.8, 'star', 3, ['童话', '治愈', '合家欢'], '一对兄妹误入会说话的黑森林，必须集齐十二颗露珠，才能把被施了魔法的村庄变回原样。'],
  ['罗马慢生活', 'LA DOLCE ROMA', ['意大利剧', '喜剧片', '爱情片', '剧情片'], 2025, 10, 8.9, 'city', 4, ['美食', '浪漫', '轻喜'], '失恋的上海姑娘带着外婆的提拉米苏食谱来到罗马，在一条小巷里支起了一张永远热闹的餐桌。'],
  ['威尼斯假面', 'MASKS OF VENICE', ['意大利剧', '悬疑片', '历史片', '爱情片'], 2026, 8, 9.0, 'gate', 2, ['复古', '悬疑', '浪漫'], '狂欢节期间，修复师在一幅古画背后发现一封用密码写成的信，揭开了家族百年的秘密。'],
  ['巴塞罗那变奏曲', 'BARCELONA RHAPSODY', ['西班牙剧', '爱情片', '喜剧片', '剧情片'], 2025, 8, 8.8, 'frame', 8, ['高迪', '浪漫', '乌龙'], '建筑系交换生与街头小提琴手因为一场乌龙合租，在巴塞罗那的彩色屋顶下越走越近。'],
  ['马德里的午夜', 'MIDNIGHT IN MADRID', ['西班牙剧', '惊悚片', '犯罪片', '动作片'], 2026, 10, 8.9, 'city', 10, ['动作', '犯罪', '反转'], '马德里最年轻的谈判专家接到一通来自自己号码的电话，电话里的声音说：你还有六十分钟。'],
  ['贝加尔湖的冬天', 'WINTER ON BAIKAL', ['俄罗斯剧', '爱情片', '剧情片'], 2025, 8, 8.9, 'mountain', 1, ['冬日', '史诗', '慢热'], '二战后的西伯利亚小站，一对因战争失散的恋人在贝加尔湖的蓝冰上意外重逢。'],
  ['冬宫密档', 'ARCHIVES OF THE WINTER PALACE', ['俄罗斯剧', '历史片', '战争片', '悬疑片'], 2026, 10, 9.0, 'gate', 10, ['历史', '战争', '史诗'], '列宁格勒围城期间，博物馆管理员们用一本空画册，偷偷记录下被转移的每一件国宝。'],
  ['落基山营地', 'ROCKY MOUNTAIN CAMP', ['加拿大剧', '剧情片', '儿童片', '喜剧片'], 2025, 10, 8.8, 'mountain', 3, ['自然', '成长', '治愈'], '五个城市孩子被父母送进落基山夏令营，在没有信号的森林里学会了生火、道歉和告别。'],
  ['多伦多的雨夜', 'RAINY NIGHT IN TORONTO', ['加拿大剧', '爱情片', '剧情片'], 2026, 10, 8.8, 'city', 9, ['都市', '重逢', '治愈'], '错过多年的初恋在异国他乡的雨夜重逢，一个是要回国的建筑师，一个是决定留下的电台主播。'],
  ['黄金海岸的夏天', 'GOLD COAST SUMMER', ['澳大利亚剧', '爱情片', '喜剧片', '剧情片'], 2026, 10, 8.7, 'wave', 1, ['海边', '青春', '治愈'], '冲浪教练和来澳打工度假的医学生约定：这个夏天，只谈浪，不谈未来。'],
  ['内陆谜踪', 'OUTBACK MYSTERY', ['澳大利亚剧', '惊悚片', '犯罪片', '悬疑片'], 2025, 8, 8.8, 'moon', 4, ['荒野', '悬疑', '生存'], '一辆抛锚的房车，四位互不相识的旅人，和澳洲内陆一条消失在地图上的公路。'],
  ['里约狂欢之后', 'AFTER THE RIO CARNIVAL', ['巴西剧', '犯罪片', '动作片', '剧情片'], 2026, 10, 8.9, 'city', 4, ['街头', '热血', '群像'], '狂欢节结束后的第一个清晨，贫民窟里的桑巴舞校少年捡到一只装满秘密的手提箱。'],
  ['亚马逊的歌声', 'SONG OF THE AMAZON', ['巴西剧', '纪录片', '音乐片'], 2025, 6, 9.1, 'wave', 3, ['自然', '原生态', '治愈'], '摄制组深入亚马逊雨林，记录古老部落的歌声与一条河流的四季。'],
];

function buildShows(rawList, prefix, region, regionLabel) {
  return rawList.map((row, index) => {
    const [title, subtitle, tags, year, episodesCount, rating, motif, palette, moods, synopsis] =
      row;
    const genreTags = tags.filter((tag) => GENRE_CATEGORIES.includes(tag));
    const resolvedRegionLabel =
      region === 'other' ? normalizeRegionLabel(tags[0]) : normalizeRegionLabel(regionLabel);
    const categoryTags = Array.from(new Set([resolvedRegionLabel, ...genreTags]));
    return {
      id: `${prefix}-${String(index + 1).padStart(2, '0')}`,
      title,
      subtitle,
      region,
      regionLabel: resolvedRegionLabel,
      tags: categoryTags,
      moods,
      year,
      episodesCount,
      rating,
      motif,
      palette,
      synopsis,
      source: 'builtin',
      episodes: null,
    };
  });
}

const KR_SHOWS = buildShows(KR_RAW, 'kr', 'kr', '韩剧');
const CN_SHOWS = buildShows(CN_RAW, 'cn', 'cn', '国产剧');
const JP_SHOWS = buildShows(JP_RAW, 'jp', 'jp', '日剧');
const OTHER_SHOWS = buildShows(OTHER_RAW, 'intl', 'other', '其他');

export const BUILTIN_SHOWS = [...KR_SHOWS, ...CN_SHOWS, ...JP_SHOWS, ...OTHER_SHOWS];

export const BUILTIN_BY_ID = new Map(BUILTIN_SHOWS.map((show) => [show.id, show]));

export const REGION_GROUPS = {
  kr: KR_SHOWS,
  cn: CN_SHOWS,
  jp: JP_SHOWS,
  all: BUILTIN_SHOWS,
};

export const HERO_COUNT = 3;
export const GRID_INITIAL = 6;

export function getRegionTab(key) {
  return REGION_TABS.find((tab) => tab.key === key) ?? REGION_TABS[0];
}

export function createFeedSeed() {
  return Math.floor(Math.random() * 0x7fffffff) + 1;
}

function mulberry32(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleWithSeed(list, seed) {
  const result = [...list];
  if (!seed) return result;
  const random = mulberry32(seed);
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function getOrderedPool(regionKey, seed = 0, groups = REGION_GROUPS) {
  const sourceGroups = groups ?? REGION_GROUPS;
  const pool = sourceGroups[regionKey] ?? REGION_GROUPS[regionKey] ?? KR_SHOWS;
  return seed ? shuffleWithSeed(pool, seed) : pool;
}

export function getFeaturedShows(regionKey, seed = 0, groups) {
  return getOrderedPool(regionKey, seed, groups).slice(0, HERO_COUNT);
}

export function getFeedShows(regionKey, seed = 0, groups) {
  return getOrderedPool(regionKey, seed, groups).slice(HERO_COUNT);
}

export function getRankedRail(regionKey, offset = 0, size = 8, seed = 0, groups) {
  const featuredIds = new Set(getFeaturedShows(regionKey, seed, groups).map((show) => show.id));
  const sourceGroups = groups ?? REGION_GROUPS;
  const pool = (sourceGroups[regionKey] ?? REGION_GROUPS[regionKey] ?? KR_SHOWS).filter(
    (show) => !featuredIds.has(show.id),
  );
  const sorted = [...pool].sort((a, b) => b.rating - a.rating);
  if (sorted.length === 0) return [];
  const start = ((offset * size) % sorted.length + sorted.length) % sorted.length;
  return Array.from({ length: Math.min(size, sorted.length) }, (_, index) => {
    return sorted[(start + index) % sorted.length];
  });
}

export function getGridBatchSize(regionKey) {
  return regionKey === 'kr' ? 6 : 4;
}

export function hashString(input) {
  let hash = 2166136261;
  const text = String(input ?? '');
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

// 内置 10 段本地示例短片，随仓库一起部署；每部剧固定对应其中一段，切换集数依次轮换
export const DEMO_VIDEOS = [
  { src: `${BASE_URL}videos/flower.mp4`, label: '花间', local: true },
  { src: `${BASE_URL}videos/friday.mp4`, label: '周五', local: true },
  { src: `${BASE_URL}videos/sintel-trailer.mp4`, label: 'Sintel', local: true },
  { src: `${BASE_URL}videos/big-buck-bunny-30s.mp4`, label: '大雄兔', local: true },
  { src: `${BASE_URL}videos/crystal.mp4`, label: '水晶花', local: true },
  { src: `${BASE_URL}videos/elf.mp4`, label: '小精灵', local: true },
  { src: `${BASE_URL}videos/frog.mp4`, label: '小青蛙', local: true },
  { src: `${BASE_URL}videos/monster.mp4`, label: '小怪兽', local: true },
  { src: `${BASE_URL}videos/pig.mp4`, label: '小粉猪', local: true },
  { src: `${BASE_URL}videos/rabbit.mp4`, label: '小白兔', local: true },
];

export function getDemoVideoSrc(showId, episodeIndex = 0) {
  const seed = hashString(showId);
  const index = Math.max(0, Math.trunc(Number(episodeIndex) || 0));
  return DEMO_VIDEOS[(seed + index) % DEMO_VIDEOS.length].src;
}

export function getEpisodeList(show) {
  if (!show) return [];
  if (Array.isArray(show.episodes) && show.episodes.length > 0) {
    return show.episodes.map((episode, index) => ({
      index,
      name: episode.name || `第${index + 1}集`,
      src: episode.url || episode.src,
      isDemo: false,
    }));
  }
  const count = Math.max(1, Number(show.episodesCount) || 1);
  return Array.from({ length: count }, (_, index) => ({
    index,
    name: `第${index + 1}集`,
    src: getDemoVideoSrc(show.id, index),
    isDemo: true,
  }));
}

export function getEpisodeCount(show) {
  if (!show) return 0;
  if (Array.isArray(show.episodes) && show.episodes.length > 0) return show.episodes.length;
  return Math.max(1, Number(show.episodesCount) || 1);
}

export function matchesCategory(show, genre, regionLabel) {
  const tags = show.tags ?? [];
  if (genre && !tags.includes(genre)) return false;
  if (regionLabel && !tags.includes(regionLabel)) return false;
  return true;
}

export function filterShows(shows, { genre = '', regionLabel = '', query = '' } = {}) {
  const keyword = query.trim().toLowerCase();
  return shows.filter((show) => {
    if (!matchesCategory(show, genre, regionLabel)) return false;
    if (!keyword) return true;
    const haystack = [show.title, show.subtitle, show.regionLabel, ...(show.tags ?? []), ...(show.moods ?? [])]
      .join(' ')
      .toLowerCase();
    return haystack.includes(keyword);
  });
}

export const SUGGESTED_KEYWORDS = ['爱情', '悬疑', '喜剧', '国产剧', '韩剧', '日剧', '美剧', '英剧'];

export function getResumeInfo(show, progress) {
  const count = getEpisodeCount(show);
  const entry = progress?.[show.id];
  if (!entry) return { episode: 0, startAt: 0, hasProgress: false, finished: false };
  const episode = Math.min(Math.max(0, Number(entry.episode) || 0), Math.max(0, count - 1));
  const duration = Number(entry.duration) || 0;
  const time = Number(entry.time) || 0;
  const finished = episode >= count - 1 && duration > 0 && time >= duration - 1;
  const startAt = !finished && time > 4 && (duration === 0 || time < duration - 2) ? time : 0;
  return { episode, startAt, hasProgress: true, finished };
}
