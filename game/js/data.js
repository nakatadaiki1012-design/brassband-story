// ゲームの中身のデータ。数字を変えると難しさが変わる
export const SKILLS = ['音色', 'リズム感', '音程', '技術', '表現力'];
export const PARTS = { f: 'フルート', o: 'オーボエ', c: 'クラリネット', g: 'ファゴット', s: 'サックス', h: 'ホルン', t: 'トランペット', b: 'トロンボーン', e: 'ユーフォニアム', u: 'チューバ', k: 'コントラバス', p: '打楽器' };
export const ORDER = Object.keys(PARTS).join('');
export const TRAITS = {
  hard: ['努力家', 'よく伸びるが、疲れをためやすい'], stage: ['本番に強い', '大会や演奏会で力を出す'], shy: ['あがり症', '本番で崩れやすい。出番を重ねると克服する'],
  mood: ['盛り上げ役', 'まわりのやる気を上げる'], rival: ['負けず嫌い', '同じ楽器に仲間がいるとよく伸びる'], calm: ['マイペース', 'やる気が上がりにくく、下がりにくい'],
};
// need:求められる力[音色,リズム感,音程,技術,表現力] w:曲が目立たせる力の重み power:必要な総合力 size:合う人数 key:活躍するパート
export const SONGS = [
  { id: 'path', name: '朝もやの小径', lv: 1, need: [26, 16, 24, 12, 26], w: [3, 1, 2, 1, 3], power: 260, size: [6, 20], key: 'c', cost: 10000, text: 'ゆったりした歌が続く。音の美しさがそのまま出る。' },
  { id: 'dance', name: '小さな村の踊り', lv: 1, need: [18, 28, 18, 22, 20], w: [1, 4, 1, 2, 2], power: 260, size: [6, 22], key: 's', cost: 10000, text: '弾むリズムの舞曲。そろうと一気に楽しくなる。' },
  { id: 'ode', name: '歓喜の歌(ベートーヴェン)', lv: 1, need: [22, 20, 28, 12, 20], w: [2, 1, 4, 1, 1], power: 280, size: [6, 26], key: 't', cost: 10000, text: 'だれもが知る旋律。単純だからこそ、音程がそろうと美しい。' },
  { id: 'home', name: '「新世界より」家路(ドヴォルザーク)', lv: 2, need: [38, 18, 34, 14, 38], w: [3, 0, 2, 0, 4], power: 400, size: [8, 28], key: 'h', cost: 12000, text: '夕暮れのような静かな歌。音色と表現力で聴かせる。' },
  { id: 'carmen', name: '「カルメン」闘牛士の歌(ビゼー)', lv: 2, need: [30, 38, 28, 36, 30], w: [1, 4, 1, 2, 2], power: 520, size: [14, 36], key: 't', cost: 12000, text: '勇ましく華やか。はずむリズムがそろうと盛り上がる。' },
  { id: 'jesu', name: '主よ、人の望みの喜びよ(バッハ)', lv: 3, need: [52, 48, 56, 44, 44], w: [2, 2, 4, 1, 1], power: 640, size: [10, 30], key: 'c', cost: 15000, text: '休みなく流れる旋律。少人数の澄んだ響きがよく合う。' },
  { id: 'king', name: '山の魔王の宮殿にて(グリーグ)', lv: 3, need: [44, 56, 42, 52, 46], w: [1, 4, 1, 3, 2], power: 900, size: [16, 42], key: 'u', cost: 15000, text: '低音の忍び足から、だんだん激しくなる。低音パートの見せ場。' },
  { id: 'jupiter', name: '「惑星」より木星(ホルスト)', lv: 4, need: [66, 56, 64, 58, 68], w: [3, 1, 2, 1, 4], power: 1700, size: [25, 50], key: 'h', cost: 18000, text: '雄大な旋律を、息の長い歌で聴かせる。' },
  { id: 'picture', name: '展覧会の絵(ムソルグスキー)', lv: 5, need: [78, 72, 74, 76, 74], w: [3, 2, 2, 3, 2], power: 2300, size: [30, 55], key: 't', cost: 20000, text: '輝かしいトランペットで始まる大曲。音色の豊かさが問われる。' },
  { id: 'choral', name: '月夜のコラール', lv: 2, need: [36, 20, 38, 16, 34], w: [3, 1, 4, 0, 2], power: 380, size: [8, 24], key: 'h', cost: 12000, text: '和音の響きで聴かせる。音程の甘さは隠せない。' },
  { id: 'fanfare', name: '風のファンファーレ', lv: 2, need: [36, 34, 34, 30, 26], w: [3, 3, 2, 2, 0], power: 520, size: [14, 34], key: 't', cost: 12000, text: '金管が輝く明るい曲。トランペットの見せ場が多い。' },
  { id: 'clock', name: 'からくり時計の街', lv: 3, need: [40, 54, 42, 54, 38], w: [1, 4, 1, 3, 1], power: 720, size: [12, 34], key: 'p', cost: 15000, text: '細かい音が歯車のようにかみ合う。技術とリズムの曲。' },
  { id: 'letter', name: '海を渡る手紙', lv: 3, need: [54, 38, 50, 38, 56], w: [3, 1, 2, 0, 4], power: 1000, size: [20, 45], key: 's', cost: 15000, text: '大きな波のような盛り上がり。表現力が問われる。' },
  { id: 'eight', name: '八つの風の対話', lv: 4, need: [66, 60, 68, 62, 66], w: [2, 2, 3, 1, 2], power: 720, size: [8, 20], key: 'f', cost: 18000, text: '少人数のための難曲。一人一人が主役になる。' },
  { id: 'castle', name: '炎の城塞', lv: 4, need: [62, 64, 60, 66, 54], w: [2, 3, 1, 3, 1], power: 1900, size: [30, 55], key: 'b', cost: 18000, text: '大人数の迫力で押す曲。人数が足りないと寂しく響く。' },
  { id: 'tree', name: '千年の樹', lv: 5, need: [76, 72, 76, 74, 78], w: [2, 2, 2, 2, 2], power: 2700, size: [35, 55], key: 'u', cost: 20000, text: '全国大会の強豪が選ぶ大曲。すべての力が求められる。' },
];
// 持ち曲(行事と定期演奏会で使う)
export const TUNES = {
  school: { name: '校歌', kind: '式典' }, sail: { name: '行進曲「青い帆」', kind: '本格' }, shop: { name: 'ひだまり商店街', kind: '懐かしい' },
  rocket: { name: 'ロケット・サマー', kind: 'ポップ' }, saints: { name: '聖者の行進', kind: 'ポップ' }, jingle: { name: 'ジングルベル', kind: 'ポップ' }, furusato: { name: 'ふるさと', kind: '懐かしい' }, hotaru: { name: '蛍の光', kind: '式典' }, kirakira: { name: 'きらきら星', kind: '子ども向け' }, forest: { name: '森の音楽隊', kind: '子ども向け' }, star: { name: '星降る夜に', kind: 'ポップ' },
};
const at = (m, w) => ((m + 8) % 12) * 4 + w - 1;
export const WHEN = { join: at(4, 3), song: at(5, 1), team: at(6, 4), camp: at(7, 3), leader: at(11, 1), plan: at(11, 1), ens: at(11, 3), concert: at(3, 3) };
export const YEARS = 10;
export const EXAMS = [at(5, 4), at(12, 1), at(2, 4)]; // 定期テストの週。部活は短くなる
export const CONTESTS = [
  { w: at(7, 4), name: '地区大会', mean: 41, sd: 6, pass: 4, cost: 20000, ride: 1000 }, { w: at(8, 2), name: '県大会', mean: 55, sd: 6, pass: 3, cost: 30000, ride: 2000 },
  { w: at(8, 4), name: '支部大会', mean: 68, sd: 6, pass: 2, cost: 40000, ride: 5000 }, { w: at(10, 4), name: '全国大会', mean: 81, sd: 5, pass: 0, cost: 60000, ride: 20000 },
];
// like:喜ばれる曲の種類 pay:謝礼 car:運搬費 得られるもの:rep評判 image印象 trust信頼 mood tired
export const EVENTS = [
  { id: 'welcome', w: at(4, 2), name: '新入生歓迎演奏', must: true, like: ['ポップ', '本格', '式典'], rep: 6, image: 6, place: 'room', text: '出来がよいほど、来週の新入部員が増えます。' },
  { id: 'spring', w: at(5, 3), name: '春まつり', like: ['懐かしい', 'ポップ'], pay: 20000, car: 15000, trust: 8, image: 2, place: 'spring', text: '商店街からの依頼です。' },
  { id: 'junior', w: at(6, 2), name: '中学校での演奏', like: ['ポップ', '本格'], pay: 0, car: 15000, image: 9, trust: 3, place: 'gym', text: '来年の新入部員につながるかもしれません。' },
  { id: 'baseball', best: 'saints', w: at(7, 2), name: '野球応援', must: true, like: ['ポップ', '本格', '式典'], image: 5, mood: 5, tired: 12, place: 'park', text: 'アルプススタンドから、選手に音を届けます。暑い日なので、疲れがたまります。' },
  { id: 'summer', w: at(8, 1), name: '夏まつり', like: ['懐かしい', 'ポップ'], pay: 30000, car: 15000, trust: 8, tired: 5, place: 'summer', text: '大会の時期と重なります。無理は禁物です。' },
  { id: 'culture', w: at(9, 2), name: '文化祭', must: true, like: ['ポップ', '子ども向け'], image: 8, mood: 7, place: 'gym', text: '全校生徒の前で演奏します。' },
  { id: 'senior', best: 'furusato', w: at(9, 3), name: '敬老会での演奏', like: ['懐かしい', '式典'], pay: 20000, car: 15000, trust: 9, skill: 4, place: 'comm', text: '懐かしい曲が喜ばれます。' },
  { id: 'city', w: at(10, 2), name: '市の音楽祭', like: ['本格'], pay: 0, car: 15000, rep: 9, trust: 3, place: 'civic', text: '耳の肥えたお客さんが集まります。' },
  { id: 'element', best: 'kirakira', w: at(11, 2), name: '小学校の音楽教室', like: ['子ども向け', 'ポップ'], pay: 20000, car: 15000, trust: 9, image: 3, place: 'gym', text: '子どもたちが楽しみに待っています。' },
  { id: 'xmas', best: 'jingle', w: at(12, 3), name: 'クリスマス演奏', like: ['ポップ', '懐かしい'], pay: 30000, car: 15000, trust: 6, image: 4, place: 'xmas', text: '商店街の冬の恒例行事です。' },
  { id: 'joint', w: at(2, 2), name: '合同演奏会', like: ['本格', 'ポップ'], pay: 0, car: 15000, rep: 6, skill: 3, mood: 3, place: 'art', text: 'ほかの学校と一緒に、互いの音から学びます。' },
  { id: 'gradu', best: 'hotaru', w: at(3, 1), name: '卒業式の演奏', must: true, like: ['式典'], trust: 5, mood: 2, place: 'gym', text: '3年生を送り出す大切な演奏です。' },
];
// 部門:小編成は代表になりやすいが、支部大会が最後。easy=各大会でどれだけ点の目安が下がるか
// 小編成の部の、いちばん上の大会
export const EAST = { w: at(10, 3), name: '東日本大会', mean: 74, sd: 5, pass: 0, cost: 50000, ride: 12000 };
// 課題曲:大編成の部は、4曲から1つ選んで、自由曲と一緒に演奏する
export const KADAI = [
  { id: 'k1', name: '課題曲I 行進曲「春風の通り道」', lv: 2, need: [34, 44, 34, 34, 28], w: [1, 4, 2, 2, 1], power: 500, size: [20, 55], key: 't', text: '明るいマーチ。リズム感とそろった出だしが決め手。' },
  { id: 'k2', name: '課題曲II 「朝の祈り」', lv: 2, need: [44, 26, 46, 24, 36], w: [3, 1, 4, 0, 2], power: 500, size: [20, 55], key: 'h', text: 'ゆったりした和音の曲。音色と音程がそのまま出る。' },
  { id: 'k3', name: '課題曲III 「風の紋様」', lv: 3, need: [44, 52, 46, 54, 42], w: [1, 3, 2, 4, 1], power: 800, size: [25, 55], key: 'c', text: '細かい音が多い。技術のある部向き。' },
  { id: 'k4', name: '課題曲IV 「遠い日の歌」', lv: 3, need: [52, 36, 48, 38, 54], w: [3, 1, 2, 1, 4], power: 800, size: [25, 55], key: 's', text: '大きく歌う曲。表現力で差がつく。' },
];
export const DIVS = {
  small: { name: '小編成の部', max: 30, last: 3, easy: [3, 5, 8, 0], pts: [4, 9, 15, 22], text: '30人まで。課題曲はなく、自由曲だけ。代表に届きやすく、支部の先に東日本大会がある。' },
  open: { name: '大編成の部', max: 55, last: 3, easy: [0, 0, 0, 0], pts: [5, 10, 20, 28], text: '55人まで。課題曲と自由曲の2曲を演奏する。強豪がそろうが、全国大会につながる。' },
};
// アンサンブルコンテスト:少人数のチーム
export const TEAMS = [
  { id: 'mix3', name: '管楽三重奏', need: { f: 1, c: 1, s: 1 } }, { id: 'cl3', name: 'クラリネット三重奏', need: { c: 3 } }, { id: 'fl3', name: 'フルート三重奏', need: { f: 3 } }, { id: 'sax4', name: 'サックス四重奏', need: { s: 4 } },
  { id: 'wood5', name: '木管五重奏', need: { f: 1, c: 2, s: 1, h: 1 } }, { id: 'brass5', name: '金管五重奏', need: { t: 2, h: 1, b: 1, u: 1 } }, { id: 'low4', name: 'ユーフォニアム・チューバ四重奏', need: { e: 2, u: 2 } }, { id: 'perc4', name: '打楽器四重奏', need: { p: 4 } }, { id: 'brass8', name: '金管八重奏', need: { t: 3, h: 1, b: 3, u: 1 } },
];
export const ENS = [{ w: at(1, 2), name: 'アンサンブル県大会', mean: 48, sd: 7, pass: 3 }, { w: at(2, 3), name: 'アンサンブル支部大会', mean: 72, sd: 6, pass: 2 }, { w: at(3, 2), name: 'アンサンブル全国大会', mean: 81, sd: 4, pass: 0 }];
export const GEAR = { f: 150000, o: 300000, c: 150000, g: 450000, s: 250000, h: 350000, t: 200000, b: 250000, e: 400000, u: 600000, k: 400000, p: 500000 };
export const GEARS = ['古い楽器', '整備した中古', '新しい楽器', '最高級の楽器'], GEARX = [0, .5, 1, 1.8];
export const CAMPS = [null, { name: '学校に泊まる合宿', yen: 2000, k: .6, text: '体育館で寝泊まりする手作りの合宿。' }, { name: '高原の合宿所', yen: 6000, k: 1, text: '涼しい高原で、朝から晩まで音楽づけ。' }];
// 1年の予算の使い道。4月に1つ選ぶ
export const BUDGETS = {
  save: { name: '貯金を優先する', yen: 0, text: '特別な支出はしない。勝ち進んだときや楽器のために備える' },
  teach: { name: '指導に力を入れる', yen: 60000, text: 'プロのレッスンと合奏指導が、1年間半額になる' },
  town: { name: '地域の活動に力を入れる', yen: 30000, text: '行事の謝礼が2倍になり、行事で得る信頼・評判・イメージが6割増える' },
  care: { name: '部員を支える', yen: 0, per: 3000, text: '軽食や補助。疲れが毎週よく取れ、やる気が毎週上がる' },
};
export const truck = n => n > 36 ? 80000 : n > 20 ? 50000 : 40000; // 楽器を運ぶトラック代
export const LIFE = 8; // 楽器は5年で古くなり、1段階下がる
export const HALLS = [[300, 80000, 'comm'], [600, 150000, 'civic'], [1000, 300000, 'art'], [250, 0, 'gym']]; // 席数、料金、会場(hall.js)
export const STAGES = ['civic', 'art', 'harbor', 'grand'], ENSTAGES = ['civic', 'art', 'grand']; // 大会ごとの会場
