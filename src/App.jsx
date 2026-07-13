import { useState, useEffect, useMemo, useRef } from "react";
import { ChefHat, Calendar, ShoppingCart, Droplets, Plus, X, Trash2, Check, RotateCcw, Info, Link2, Sparkles, BadgeCheck, ListOrdered, Star, Eye, Search } from "lucide-react";
import { OFFICIAL_RECIPES, officialRecipeUrl } from "./officialRecipes";

const DAYS = ["月", "火", "水", "木", "金", "土", "日"];
const MEALS = [
  { key: "morning", label: "朝" },
  { key: "noon", label: "昼" },
  { key: "evening", label: "晩" },
];
const SERVING_OPTIONS = [1, 2, 3, 4, 5, 6];
const CATEGORIES = ["煮物", "スープ", "カレー", "蒸し料理", "その他"];

// 「適量」「少々」のような単位は、数量(1適量など)を表示すると不自然なので単位だけ表示する。
const NO_AMOUNT_UNITS = new Set(["適量", "各適量", "少々", "各少々", "お好みで"]);
// 「大さじ2」のように単位を先に書くのが自然な単位。
const UNIT_FIRST_UNITS = new Set(["大さじ", "小さじ", "カップ"]);

function amountText(amount, unit) {
  if (NO_AMOUNT_UNITS.has(unit)) return unit;
  if (UNIT_FIRST_UNITS.has(unit)) return `${unit}${fmt(amount)}`;
  return `${fmt(amount)}${unit}`;
}

// 家に常備していて個別には買わないことが多い調味料。買い物リストでは初期状態で隠す。
const PANTRY_STAPLES = new Set([
  "塩", "砂糖", "きび砂糖", "しょうゆ", "醤油", "濃口しょうゆ", "薄口しょうゆ",
  "酒", "料理酒", "みりん", "酢", "黒酢",
  "こしょう", "黒こしょう", "ブラックペッパー", "あらびき黒こしょう", "塩、こしょう",
  "ごま油", "サラダ油", "オリーブオイル", "米油",
  "片栗粉", "薄力粉",
]);

function isPantryStaple(name) {
  const base = name.replace(/[(（].*/, "").trim();
  return PANTRY_STAPLES.has(base);
}

const DEFAULT_RECIPES = [
  {
    id: "r1", name: "肉じゃが", category: "煮物", servings: 4, hotCookRatio: 0.4,
    hotCookTip: "野菜は大きめの乱切りに。崩れやすいじゃがいもは一番上にのせると煮崩れしにくくなります。",
    ingredients: [
      { name: "豚バラ薄切り肉", amount: 200, unit: "g", isWater: false },
      { name: "じゃがいも", amount: 3, unit: "個", isWater: false },
      { name: "玉ねぎ", amount: 1, unit: "個", isWater: false },
      { name: "にんじん", amount: 0.5, unit: "本", isWater: false },
      { name: "醤油", amount: 3, unit: "大さじ", isWater: false },
      { name: "みりん", amount: 2, unit: "大さじ", isWater: false },
      { name: "砂糖", amount: 1, unit: "大さじ", isWater: false },
      { name: "水", amount: 200, unit: "ml", isWater: true },
    ],
    steps: [
      "じゃがいもは大きめの乱切り、玉ねぎはくし切り、にんじんは乱切りにする。",
      "内鍋に豚バラ肉、玉ねぎ、にんじんを入れ、じゃがいもを崩れないよう一番上にのせる。",
      "醤油・みりん・砂糖・水を加え、本体にセットして「煮物」メニューで加熱する。",
      "加熱が終わったら全体をやさしく混ぜて完成。",
    ],
  },
  {
    id: "r2", name: "豚汁", category: "スープ", servings: 4, hotCookRatio: 0.6,
    hotCookTip: "具材とだし汁を入れて煮物モードで加熱。仕上げに味噌を溶き入れてください。",
    ingredients: [
      { name: "豚バラ薄切り肉", amount: 150, unit: "g", isWater: false },
      { name: "大根", amount: 200, unit: "g", isWater: false },
      { name: "にんじん", amount: 0.5, unit: "本", isWater: false },
      { name: "ごぼう", amount: 0.5, unit: "本", isWater: false },
      { name: "こんにゃく", amount: 0.5, unit: "枚", isWater: false },
      { name: "味噌", amount: 4, unit: "大さじ", isWater: false },
      { name: "だし汁", amount: 600, unit: "ml", isWater: true },
    ],
    steps: [
      "大根、にんじんは薄めのいちょう切り、ごぼうはささがき、こんにゃくは小さめにちぎる。",
      "内鍋に豚バラ肉、大根、にんじん、ごぼう、こんにゃく、だし汁を入れる。",
      "本体にセットして「スープ」メニューで加熱する。",
      "加熱が終わったら味噌を溶き入れて完成。",
    ],
  },
  {
    id: "r3", name: "鶏肉と大根の煮物", category: "煮物", servings: 4, hotCookRatio: 0.3,
    hotCookTip: "大根は面取りすると味がしみやすくなります。水は控えめでも大根から水分が出ます。",
    ingredients: [
      { name: "鶏もも肉", amount: 300, unit: "g", isWater: false },
      { name: "大根", amount: 400, unit: "g", isWater: false },
      { name: "しょうが", amount: 1, unit: "かけ", isWater: false },
      { name: "醤油", amount: 3, unit: "大さじ", isWater: false },
      { name: "みりん", amount: 3, unit: "大さじ", isWater: false },
      { name: "砂糖", amount: 1, unit: "大さじ", isWater: false },
      { name: "水", amount: 150, unit: "ml", isWater: true },
    ],
    steps: [
      "大根は面取りしたいちょう切り、鶏もも肉は一口大に切る。",
      "内鍋に鶏肉、大根、しょうがを入れる。",
      "醤油・みりん・砂糖・水を加え、本体にセットして「煮物」メニューで加熱する。",
      "加熱後、全体を混ぜて味をなじませる。",
    ],
  },
  {
    id: "r4", name: "基本のカレー", category: "カレー", servings: 4, hotCookRatio: 0.375,
    hotCookTip: "具材の水分で十分とろみが出ます。ルーは加熱終了後、混ぜながら溶かし入れてください。",
    ingredients: [
      { name: "豚肉(カレー用)", amount: 300, unit: "g", isWater: false },
      { name: "じゃがいも", amount: 2, unit: "個", isWater: false },
      { name: "玉ねぎ", amount: 2, unit: "個", isWater: false },
      { name: "にんじん", amount: 1, unit: "本", isWater: false },
      { name: "カレールー", amount: 1, unit: "箱", isWater: false },
      { name: "水", amount: 800, unit: "ml", isWater: true },
    ],
    steps: [
      "じゃがいも・玉ねぎ・にんじんは大きめの一口大に切る。",
      "内鍋に豚肉、じゃがいも、玉ねぎ、にんじん、水を入れ、本体にセットして「カレー」メニューで加熱する。",
      "加熱後、いったん取り出しルーを割り入れて混ぜ、とろみがつくまでよく溶かす。",
    ],
  },
  {
    id: "r5", name: "ポトフ", category: "スープ", servings: 4, hotCookRatio: 0.5,
    hotCookTip: "野菜は皮ごと大きめに切ると煮崩れしにくく、栄養も逃げにくいです。",
    ingredients: [
      { name: "ソーセージ", amount: 8, unit: "本", isWater: false },
      { name: "キャベツ", amount: 0.5, unit: "個", isWater: false },
      { name: "じゃがいも", amount: 3, unit: "個", isWater: false },
      { name: "にんじん", amount: 1, unit: "本", isWater: false },
      { name: "玉ねぎ", amount: 1, unit: "個", isWater: false },
      { name: "コンソメ", amount: 2, unit: "個", isWater: false },
      { name: "水", amount: 600, unit: "ml", isWater: true },
    ],
    steps: [
      "キャベツはくし切り、じゃがいも・にんじん・玉ねぎは大きめに切る。",
      "内鍋にソーセージ、野菜、コンソメ、水を入れる。",
      "本体にセットして「スープ」メニューで加熱する。",
      "加熱後、塩こしょうで味を調えて完成。",
    ],
  },
  {
    id: "r6", name: "筑前煮", category: "煮物", servings: 4, hotCookRatio: 0.5,
    hotCookTip: "根菜は乱切りにして下から詰めると全体に火が通りやすくなります。",
    ingredients: [
      { name: "鶏もも肉", amount: 250, unit: "g", isWater: false },
      { name: "れんこん", amount: 150, unit: "g", isWater: false },
      { name: "にんじん", amount: 0.5, unit: "本", isWater: false },
      { name: "ごぼう", amount: 0.5, unit: "本", isWater: false },
      { name: "こんにゃく", amount: 1, unit: "枚", isWater: false },
      { name: "しいたけ", amount: 4, unit: "枚", isWater: false },
      { name: "醤油", amount: 3, unit: "大さじ", isWater: false },
      { name: "みりん", amount: 2, unit: "大さじ", isWater: false },
      { name: "砂糖", amount: 2, unit: "大さじ", isWater: false },
      { name: "水", amount: 100, unit: "ml", isWater: true },
    ],
    steps: [
      "根菜は乱切りにして下から詰めると全体に火が通りやすくなります。",
      "内鍋に鶏もも肉、れんこん、にんじん、ごぼう、こんにゃく、しいたけを入れる。",
      "醤油・みりん・砂糖・水を加え、本体にセットして「煮物」メニューで加熱する。",
      "加熱後、全体を混ぜて味をなじませる。",
    ],
  },
];

const STYLE = `
.hc-app {
  --bg: #EFF1E6;
  --surface: #FFFFFF;
  --surface-alt: #E4E7D6;
  --ink: #262420;
  --ink-soft: #78766a;
  --indigo: #1F3A3D;
  --indigo-dark: #16292B;
  --gold: #D9A62E;
  --persimmon: #C1502E;
  --line: #D8D6C5;
  background: var(--bg);
  color: var(--ink);
  font-family: 'Zen Kaku Gothic New', 'Hiragino Sans', sans-serif;
  min-height: 100%;
}
.hc-app * { box-sizing: border-box; }
.hc-display { font-family: 'Zen Maru Gothic', 'Hiragino Maru Gothic Pro', sans-serif; }
.hc-mono { font-family: 'JetBrains Mono', monospace; font-variant-numeric: tabular-nums; }

.hc-tabbar { background: var(--indigo); }
.hc-tab { color: #B9C7C4; transition: all .15s ease; border-bottom: 3px solid transparent; }
.hc-tab.active { color: #fff; border-bottom: 3px solid var(--gold); }
.hc-tab:hover:not(.active) { color: #fff; }

.hc-card {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 14px;
  position: relative;
}
.hc-card::before {
  content: "";
  position: absolute;
  top: 14px; left: 14px;
  width: 10px; height: 10px;
  border-radius: 50%;
  background: var(--bg);
  border: 1px solid var(--line);
}
.hc-chip {
  display: inline-block;
  font-size: 12px;
  padding: 2px 10px;
  border-radius: 999px;
  background: var(--surface-alt);
  color: var(--indigo-dark);
  font-weight: 600;
}
.hc-filter-chip {
  font-size: 12px;
  padding: 4px 12px;
  border-radius: 999px;
  background: var(--surface);
  border: 1px solid var(--line);
  color: var(--ink-soft);
  font-weight: 600;
  transition: all .15s ease;
}
.hc-filter-chip:hover { background: var(--surface-alt); }
.hc-filter-chip.active {
  background: var(--indigo);
  border-color: var(--indigo);
  color: #fff;
}
.hc-badge-official {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--persimmon);
  color: #fff;
  font-weight: 700;
}
.hc-btn-primary {
  background: var(--indigo);
  color: #fff;
  border-radius: 10px;
  transition: background .15s ease;
}
.hc-btn-primary:hover { background: var(--indigo-dark); }
.hc-btn-gold {
  background: var(--gold);
  color: var(--indigo-dark);
  border-radius: 10px;
  font-weight: 700;
}
.hc-btn-gold:hover { filter: brightness(1.05); }
.hc-btn-ghost {
  background: transparent;
  border: 1px solid var(--line);
  color: var(--ink);
  border-radius: 10px;
}
.hc-btn-ghost:hover { background: var(--surface-alt); }

.hc-toggle {
  width: 46px; height: 26px;
  background: #D3D0BE;
  border-radius: 999px;
  position: relative;
  transition: background .2s ease;
  flex-shrink: 0;
}
.hc-toggle.on { background: var(--persimmon); }
.hc-toggle-dot {
  position: absolute; top: 3px; left: 3px;
  width: 20px; height: 20px; border-radius: 50%;
  background: #fff;
  transition: left .2s ease;
  box-shadow: 0 1px 3px rgba(0,0,0,.25);
}
.hc-toggle.on .hc-toggle-dot { left: 23px; }

.hc-day-cell {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 12px;
}
.hc-day-badge {
  width: 28px; height: 28px;
  border-radius: 50%;
  background: var(--gold);
  color: var(--indigo-dark);
  font-weight: 700;
  display: flex; align-items: center; justify-content: center;
}

.hc-receipt {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 4px;
  position: relative;
}
.hc-receipt::after {
  content: "";
  position: absolute;
  left: 0; right: 0; bottom: -6px;
  height: 12px;
  background:
    linear-gradient(135deg, var(--bg) 50%, transparent 50%) 0 0 / 12px 12px,
    linear-gradient(-135deg, var(--bg) 50%, transparent 50%) 0 0 / 12px 12px;
  background-repeat: repeat-x;
}

select.hc-select {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 8px;
  color: var(--ink);
}

input.hc-input, textarea.hc-input {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 8px;
  color: var(--ink);
}
input.hc-input:focus, textarea.hc-input:focus, select.hc-select:focus, button:focus-visible {
  outline: 2px solid var(--persimmon);
  outline-offset: 1px;
}
`;

function loadFont() {
  if (document.getElementById("hc-font-link")) return;
  const link = document.createElement("link");
  link.id = "hc-font-link";
  link.rel = "stylesheet";
  link.href = "https://fonts.googleapis.com/css2?family=Zen+Maru+Gothic:wght@500;700&family=Zen+Kaku+Gothic+New:wght@400;500;700&family=JetBrains+Mono:wght@500&display=swap";
  document.head.appendChild(link);
}

function loadFromStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function scaledAmount(ing, recipe) {
  if (!ing.isWater) return ing.amount;
  const ratio = recipe?.hotCookRatio ?? 0.5;
  const v = ing.amount * ratio;
  return Math.round(v * 10) / 10;
}

function servingsText(recipe) {
  return recipe.servingsLabel || `${recipe.servings}人分`;
}

function fmt(n) {
  return Number.isInteger(n) ? n : Math.round(n * 10) / 10;
}

function initialRecipes() {
  const stored = loadFromStorage("hc-recipes", null);
  const base = stored || DEFAULT_RECIPES;
  const knownIds = new Set(base.map((r) => r.id));
  // ユーザーが削除した公式レシピは「新着」として復活させない
  const removed = new Set(loadFromStorage("hc-removed-official", []));
  const missingOfficial = OFFICIAL_RECIPES.filter((r) => !knownIds.has(r.id) && !removed.has(r.id));
  return [...base, ...missingOfficial];
}

function initialWeekPlan() {
  const stored = loadFromStorage("hc-weekplan", {});
  const next = {};
  Object.entries(stored).forEach(([day, val]) => {
    if (!val) return;
    if (typeof val === "string") {
      // 旧形式(曜日ごとに1レシピのみ)は「晩」に割り当てて引き継ぐ
      next[day] = { evening: { recipeId: val, servings: null } };
    } else {
      next[day] = val;
    }
  });
  return next;
}

export default function App() {
  const [recipes, setRecipes] = useState(initialRecipes);
  const [weekPlan, setWeekPlan] = useState(initialWeekPlan);
  const [checked, setChecked] = useState(() => loadFromStorage("hc-checked", {}));
  const [favorites, setFavorites] = useState(() => loadFromStorage("hc-favorites", []));
  const [tab, setTab] = useState("recipes");
  const [openRecipeId, setOpenRecipeId] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const [showPantry, setShowPantry] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const listScrollRef = useRef(0);

  useEffect(() => {
    loadFont();
  }, []);

  // 詳細を開いたら先頭から表示し、一覧に戻ったら元のスクロール位置に戻す
  useEffect(() => {
    if (openRecipeId) {
      window.scrollTo(0, 0);
    } else {
      window.scrollTo(0, listScrollRef.current);
    }
  }, [openRecipeId]);

  useEffect(() => {
    try {
      localStorage.setItem("hc-recipes", JSON.stringify(recipes));
    } catch {
      setError("保存に失敗しました");
    }
  }, [recipes]);
  useEffect(() => {
    try {
      localStorage.setItem("hc-weekplan", JSON.stringify(weekPlan));
    } catch {
      setError("保存に失敗しました");
    }
  }, [weekPlan]);
  useEffect(() => {
    try {
      localStorage.setItem("hc-checked", JSON.stringify(checked));
    } catch {
      setError("保存に失敗しました");
    }
  }, [checked]);
  useEffect(() => {
    try {
      localStorage.setItem("hc-favorites", JSON.stringify(favorites));
    } catch {
      setError("保存に失敗しました");
    }
  }, [favorites]);

  const openRecipe = recipes.find((r) => r.id === openRecipeId) || null;
  const favoriteRecipes = recipes.filter((r) => favorites.includes(r.id));

  function openRecipeDetail(id) {
    listScrollRef.current = window.scrollY;
    setOpenRecipeId(id);
  }

  function toggleFavorite(id) {
    setFavorites((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  // レシピ名または材料名で絞り込む
  const visibleRecipes = useMemo(() => {
    const q = query.trim();
    return recipes.filter(
      (r) =>
        (categoryFilter === "all" || r.category === categoryFilter) &&
        (!q || r.name.includes(q) || r.ingredients.some((ing) => ing.name.includes(q)))
    );
  }, [recipes, query, categoryFilter]);

  // 献立タブのプルダウン用: お気に入りを先頭に、あとはカテゴリごとに五十音順で並べる
  const planGroups = useMemo(() => {
    const sorted = [...recipes].sort((a, b) => a.name.localeCompare(b.name, "ja"));
    const favSet = new Set(favorites);
    const groups = [];
    const favGroup = sorted.filter((r) => favSet.has(r.id));
    if (favGroup.length > 0) groups.push({ label: "★ お気に入り", recipes: favGroup });
    const rest = sorted.filter((r) => !favSet.has(r.id));
    const known = new Set(CATEGORIES);
    CATEGORIES.forEach((c) => {
      const inCategory = rest.filter((r) => r.category === c);
      if (inCategory.length > 0) groups.push({ label: c, recipes: inCategory });
    });
    const others = rest.filter((r) => !known.has(r.category));
    if (others.length > 0) groups.push({ label: "その他のカテゴリ", recipes: others });
    return groups;
  }, [recipes, favorites]);

  const { shoppingList, pantryList } = useMemo(() => {
    const map = {};
    Object.values(weekPlan).forEach((dayMeals) => {
      if (!dayMeals) return;
      Object.values(dayMeals).forEach((entry) => {
        if (!entry || !entry.recipeId) return;
        const recipe = recipes.find((r) => r.id === entry.recipeId);
        if (!recipe) return;
        const servings = entry.servings || recipe.servings;
        const multiplier = recipe.servings ? servings / recipe.servings : 1;
        recipe.ingredients.forEach((ing) => {
          if (ing.isWater) return;
          const key = ing.name + "__" + ing.unit;
          if (!map[key]) map[key] = { name: ing.name, unit: ing.unit, amount: 0 };
          map[key].amount += ing.amount * multiplier;
        });
      });
    });
    const all = Object.values(map).sort((a, b) => a.name.localeCompare(b.name, "ja"));
    return {
      shoppingList: all.filter((item) => !isPantryStaple(item.name)),
      pantryList: all.filter((item) => isPantryStaple(item.name)),
    };
  }, [weekPlan, recipes]);

  function setMeal(dayIdx, mealKey, recipeId, servings) {
    setWeekPlan((prev) => {
      const day = prev[dayIdx] || {};
      if (!recipeId) {
        const nextDay = { ...day };
        delete nextDay[mealKey];
        return { ...prev, [dayIdx]: nextDay };
      }
      const recipe = recipes.find((r) => r.id === recipeId);
      return {
        ...prev,
        [dayIdx]: { ...day, [mealKey]: { recipeId, servings: servings ?? recipe?.servings ?? 4 } },
      };
    });
  }

  function setMealServings(dayIdx, mealKey, servings) {
    setWeekPlan((prev) => {
      const day = prev[dayIdx] || {};
      const meal = day[mealKey];
      if (!meal) return prev;
      return { ...prev, [dayIdx]: { ...day, [mealKey]: { ...meal, servings } } };
    });
  }

  function deleteRecipe(id) {
    const recipe = recipes.find((r) => r.id === id);
    if (!window.confirm(`「${recipe?.name ?? "このレシピ"}」を削除しますか？`)) return;
    // 公式レシピは次回起動時の「新着マージ」で復活しないよう、削除済みとして記録する
    if (id.startsWith("off-")) {
      const removed = loadFromStorage("hc-removed-official", []);
      if (!removed.includes(id)) {
        try {
          localStorage.setItem("hc-removed-official", JSON.stringify([...removed, id]));
        } catch {
          setError("保存に失敗しました");
        }
      }
    }
    setRecipes((prev) => prev.filter((r) => r.id !== id));
    setWeekPlan((prev) => {
      const next = {};
      Object.entries(prev).forEach(([day, meals]) => {
        const nextMeals = {};
        Object.entries(meals || {}).forEach(([mealKey, entry]) => {
          if (entry && entry.recipeId !== id) nextMeals[mealKey] = entry;
        });
        next[day] = nextMeals;
      });
      return next;
    });
    setFavorites((prev) => prev.filter((x) => x !== id));
    if (openRecipeId === id) setOpenRecipeId(null);
  }

  function addRecipe(newRecipe) {
    setRecipes((prev) => [...prev, newRecipe]);
    setShowAdd(false);
  }

  function toggleChecked(key) {
    setChecked((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  function resetChecked() {
    setChecked({});
  }

  return (
    <div className="hc-app" style={{ minHeight: 600 }}>
      <style>{STYLE}</style>

      <header className="hc-tabbar px-4 pt-4 pb-0">
        <div className="flex items-center gap-2 mb-3 px-1">
          <ChefHat size={22} color="#D9A62E" />
          <h1 className="hc-display text-white text-lg" style={{ letterSpacing: "0.02em" }}>
            ホットクック献立プランナー
          </h1>
        </div>
        <nav className="flex flex-wrap gap-1">
          <button
            className={`hc-tab px-4 py-2 text-sm font-medium flex items-center gap-1.5 ${tab === "recipes" ? "active" : ""}`}
            onClick={() => setTab("recipes")}
          >
            <ChefHat size={15} /> レシピ
          </button>
          <button
            className={`hc-tab px-4 py-2 text-sm font-medium flex items-center gap-1.5 ${tab === "plan" ? "active" : ""}`}
            onClick={() => setTab("plan")}
          >
            <Calendar size={15} /> 今週の献立
          </button>
          <button
            className={`hc-tab px-4 py-2 text-sm font-medium flex items-center gap-1.5 ${tab === "favorites" ? "active" : ""}`}
            onClick={() => setTab("favorites")}
          >
            <Star size={15} /> お気に入り
          </button>
          <button
            className={`hc-tab px-4 py-2 text-sm font-medium flex items-center gap-1.5 ${tab === "shopping" ? "active" : ""}`}
            onClick={() => setTab("shopping")}
          >
            <ShoppingCart size={15} /> 買い物リスト
          </button>
          <button
            className={`hc-tab px-4 py-2 text-sm font-medium flex items-center gap-1.5 ${tab === "import" ? "active" : ""}`}
            onClick={() => setTab("import")}
          >
            <Link2 size={15} /> URLから追加
          </button>
        </nav>
      </header>

      <main className="p-4">
        {error && (
          <div className="mb-3 text-xs px-3 py-2 rounded" style={{ background: "#F6E4DC", color: "var(--persimmon)" }}>
            {error}
          </div>
        )}

        {tab === "recipes" && !openRecipe && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm" style={{ color: "var(--ink-soft)" }}>タップして材料とホットクック換算を確認</p>
              <button
                className="hc-btn-gold text-sm px-3 py-1.5 flex items-center gap-1"
                onClick={() => setShowAdd(true)}
              >
                <Plus size={15} /> レシピを追加
              </button>
            </div>

            <div className="relative mb-2" style={{ maxWidth: 420 }}>
              <Search size={15} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--ink-soft)" }} />
              <input
                className="hc-input w-full text-sm py-2"
                style={{ paddingLeft: 32, paddingRight: query ? 32 : 12 }}
                placeholder="レシピ名・材料名で検索"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {query && (
                <button
                  onClick={() => setQuery("")}
                  aria-label="検索をクリア"
                  style={{ position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)", color: "var(--ink-soft)" }}
                >
                  <X size={15} />
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1.5 mb-3">
              {["all", ...CATEGORIES].map((c) => (
                <button
                  key={c}
                  className={`hc-filter-chip ${categoryFilter === c ? "active" : ""}`}
                  onClick={() => setCategoryFilter(c)}
                >
                  {c === "all" ? "すべて" : c}
                </button>
              ))}
              <span className="text-xs ml-1" style={{ color: "var(--ink-soft)" }}>{visibleRecipes.length}件</span>
            </div>

            {visibleRecipes.length === 0 ? (
              <div className="hc-card p-6 text-center" style={{ color: "var(--ink-soft)" }}>
                <p className="text-sm">条件に合うレシピが見つかりませんでした。検索語や絞り込みを変えてみてください。</p>
              </div>
            ) : (
              <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))" }}>
                {visibleRecipes.map((r) => (
                  <RecipeCard
                    key={r.id}
                    recipe={r}
                    isFavorite={favorites.includes(r.id)}
                    onOpen={() => openRecipeDetail(r.id)}
                    onToggleFavorite={() => toggleFavorite(r.id)}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {tab === "favorites" && !openRecipe && (
          <div>
            <p className="text-sm mb-3" style={{ color: "var(--ink-soft)" }}>
              星アイコンをタップしてお気に入りに追加したレシピです。
            </p>
            {favoriteRecipes.length === 0 ? (
              <div className="hc-card p-6 text-center" style={{ color: "var(--ink-soft)" }}>
                <p className="text-sm">まだお気に入りがありません。レシピの星アイコンをタップして追加できます。</p>
              </div>
            ) : (
              <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))" }}>
                {favoriteRecipes.map((r) => (
                  <RecipeCard
                    key={r.id}
                    recipe={r}
                    isFavorite={true}
                    onOpen={() => openRecipeDetail(r.id)}
                    onToggleFavorite={() => toggleFavorite(r.id)}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {(tab === "recipes" || tab === "favorites") && openRecipe && (
          <RecipeDetail
            recipe={openRecipe}
            isFavorite={favorites.includes(openRecipe.id)}
            onToggleFavorite={() => toggleFavorite(openRecipe.id)}
            onBack={() => setOpenRecipeId(null)}
            onDelete={() => deleteRecipe(openRecipe.id)}
            onAddToPlan={(dayIdx, mealKey, servings) => setMeal(dayIdx, mealKey, openRecipe.id, servings)}
          />
        )}

        {tab === "plan" && (
          <div>
            <p className="text-sm mb-3" style={{ color: "var(--ink-soft)" }}>
              各曜日・朝昼晩ごとに作るレシピと人数を選ぶと、下の「買い物リスト」タブに1週間分の材料がまとまります。
            </p>
            <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))" }}>
              {DAYS.map((d, idx) => {
                const dayMeals = weekPlan[idx] || {};
                return (
                  <div key={idx} className="hc-day-cell p-3">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="hc-day-badge text-xs">{d}</span>
                      <span className="text-xs" style={{ color: "var(--ink-soft)" }}>曜日</span>
                    </div>
                    {MEALS.map((meal) => {
                      const entry = dayMeals[meal.key];
                      const recipe = entry && recipes.find((r) => r.id === entry.recipeId);
                      return (
                        <div key={meal.key} className="mb-2">
                          <span className="text-xs font-medium block mb-1" style={{ color: "var(--ink-soft)" }}>{meal.label}</span>
                          <select
                            className="hc-select w-full text-sm px-2 py-1.5 mb-1"
                            value={entry?.recipeId || ""}
                            onChange={(e) => setMeal(idx, meal.key, e.target.value)}
                          >
                            <option value="">— 選択なし —</option>
                            {planGroups.map((group) => (
                              <optgroup key={group.label} label={group.label}>
                                {group.recipes.map((r) => (
                                  <option key={r.id} value={r.id}>{r.name}</option>
                                ))}
                              </optgroup>
                            ))}
                          </select>
                          {recipe && (
                            <select
                              className="hc-select text-xs px-2 py-1"
                              value={entry.servings || recipe.servings}
                              onChange={(e) => setMealServings(idx, meal.key, Number(e.target.value))}
                            >
                              {SERVING_OPTIONS.map((n) => (
                                <option key={n} value={n}>{n}人前</option>
                              ))}
                            </select>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === "shopping" && (
          <div>
            <div className="flex items-center justify-end mb-4">
              <button className="hc-btn-ghost text-xs px-3 py-1.5 flex items-center gap-1" onClick={resetChecked}>
                <RotateCcw size={13} /> チェックをリセット
              </button>
            </div>

            {shoppingList.length === 0 && pantryList.length === 0 ? (
              <div className="hc-card p-6 text-center" style={{ color: "var(--ink-soft)" }}>
                <p className="text-sm">「今週の献立」タブでレシピを選ぶと、ここに買い物リストが表示されます。</p>
              </div>
            ) : (
              <div className="hc-receipt p-5 mb-3" style={{ maxWidth: 420 }}>
                <p className="hc-display text-sm mb-3" style={{ color: "var(--indigo)" }}>今週の買い物メモ</p>
                {shoppingList.length === 0 ? (
                  <p className="text-xs mb-2" style={{ color: "var(--ink-soft)" }}>選んだ献立の材料は、すべて常備調味料でまかなえそうです。</p>
                ) : (
                  <ul>
                    {shoppingList.map((item) => (
                      <ShoppingItem key={item.name + "__" + item.unit} item={item} checked={checked} onToggle={toggleChecked} />
                    ))}
                  </ul>
                )}
                <p className="text-xs mt-4 flex items-center gap-1" style={{ color: "var(--ink-soft)" }}>
                  <Droplets size={12} /> 水・だし汁は購入不要のため除外しています
                </p>

                {pantryList.length > 0 && (
                  <div className="mt-3 pt-3" style={{ borderTop: "1px dashed var(--line)" }}>
                    <button
                      className="text-xs flex items-center gap-1"
                      style={{ color: "var(--indigo)" }}
                      onClick={() => setShowPantry((v) => !v)}
                    >
                      <Eye size={12} /> {showPantry ? "表示していない材料を隠す" : "表示していない材料を確認する"}
                    </button>
                    {showPantry && (
                      <ul className="mt-2">
                        {pantryList.map((item) => (
                          <ShoppingItem key={item.name + "__" + item.unit} item={item} checked={checked} onToggle={toggleChecked} />
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
        {tab === "import" && <ImportTab onAddManually={() => setShowAdd(true)} />}
      </main>

      {showAdd && <AddRecipeModal onClose={() => setShowAdd(false)} onSave={addRecipe} />}
    </div>
  );
}

function ShoppingItem({ item, checked, onToggle }) {
  const key = item.name + "__" + item.unit;
  const isChecked = !!checked[key];
  return (
    <li className="flex items-center gap-2 py-1.5" style={{ borderBottom: "1px dashed var(--line)" }}>
      <button
        onClick={() => onToggle(key)}
        className="flex items-center justify-center flex-shrink-0"
        style={{
          width: 20, height: 20, borderRadius: 5,
          border: `1.5px solid ${isChecked ? "var(--persimmon)" : "var(--line)"}`,
          background: isChecked ? "var(--persimmon)" : "transparent",
        }}
        aria-label={`${item.name}をチェック`}
      >
        {isChecked && <Check size={13} color="#fff" />}
      </button>
      <span
        className="text-sm flex-1"
        style={{ textDecoration: isChecked ? "line-through" : "none", color: isChecked ? "var(--ink-soft)" : "var(--ink)" }}
      >
        {item.name}
      </span>
      <span className="hc-mono text-sm" style={{ color: "var(--ink-soft)" }}>
        {amountText(item.amount, item.unit)}
      </span>
    </li>
  );
}

function RecipeCard({ recipe, isFavorite, onOpen, onToggleFavorite }) {
  return (
    <div
      className="hc-card text-left p-4 pt-5"
      style={{ cursor: "pointer", position: "relative" }}
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen(); } }}
    >
      <button
        onClick={(e) => { e.stopPropagation(); onToggleFavorite(); }}
        aria-label={isFavorite ? "お気に入りから外す" : "お気に入りに追加"}
        style={{ position: "absolute", top: 12, right: 12, color: isFavorite ? "var(--gold)" : "var(--ink-soft)" }}
      >
        <Star size={17} fill={isFavorite ? "var(--gold)" : "none"} />
      </button>
      <div className="flex items-center gap-1.5 mb-2" style={{ paddingRight: 22 }}>
        <span className="hc-chip">{recipe.category}</span>
        {recipe.isOfficial && <OfficialBadge />}
      </div>
      <h3 className="hc-display text-base mt-1 mb-1" style={{ paddingRight: 22 }}>{recipe.name}</h3>
      <p className="text-xs" style={{ color: "var(--ink-soft)" }}>
        材料 {recipe.ingredients.length}点・{servingsText(recipe)}
      </p>
    </div>
  );
}

function RecipeDetail({ recipe, isFavorite, onToggleFavorite, onBack, onDelete, onAddToPlan }) {
  const sourceUrl = recipe.isOfficial ? officialRecipeUrl(recipe.id) : null;
  const [multiplier, setMultiplier] = useState(1);
  const [showPlanPicker, setShowPlanPicker] = useState(false);
  const [planDay, setPlanDay] = useState(0);
  const [planMeal, setPlanMeal] = useState("evening");
  const [addedMsg, setAddedMsg] = useState("");
  useEffect(() => {
    setMultiplier(1);
    setShowPlanPicker(false);
    setAddedMsg("");
  }, [recipe.id]);

  function confirmAddToPlan() {
    const servings = recipe.scalable ? multiplier : recipe.servings;
    onAddToPlan(planDay, planMeal, servings);
    setShowPlanPicker(false);
    setAddedMsg(`${DAYS[planDay]}曜日の${MEALS.find((m) => m.key === planMeal).label}に反映しました`);
  }

  return (
    <div>
      <button className="text-sm mb-3 flex items-center gap-1" style={{ color: "var(--indigo)" }} onClick={onBack}>
        ← レシピ一覧に戻る
      </button>
      <div className="hc-card p-5 pt-6" style={{ maxWidth: 460 }}>
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-1.5 mb-2">
              <span className="hc-chip">{recipe.category}</span>
              {recipe.isOfficial && <OfficialBadge />}
            </div>
            <h2 className="hc-display text-xl mt-1">{recipe.name}</h2>
            <p className="text-xs mt-1" style={{ color: "var(--ink-soft)" }}>
              {recipe.scalable ? `${multiplier}人分` : servingsText(recipe)}
            </p>
            {sourceUrl && (
              <a
                href={sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs mt-1 inline-flex items-center gap-1"
                style={{ color: "var(--indigo)" }}
              >
                <Link2 size={11} /> COCORO KITCHENで見る
              </a>
            )}
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={onToggleFavorite}
              aria-label={isFavorite ? "お気に入りから外す" : "お気に入りに追加"}
              className="p-1.5"
              style={{ color: isFavorite ? "var(--gold)" : "var(--ink-soft)" }}
            >
              <Star size={18} fill={isFavorite ? "var(--gold)" : "none"} />
            </button>
            <button onClick={onDelete} aria-label="レシピを削除" className="p-1.5" style={{ color: "var(--ink-soft)" }}>
              <Trash2 size={16} />
            </button>
          </div>
        </div>

        {recipe.scalable && (
          <div className="flex items-center gap-1.5 mt-3 mb-1">
            {[1, 3, 4].map((n) => (
              <button
                key={n}
                className={n === multiplier ? "hc-btn-primary text-xs px-3 py-1.5" : "hc-btn-ghost text-xs px-3 py-1.5"}
                onClick={() => setMultiplier(n)}
              >
                {n}人分
              </button>
            ))}
          </div>
        )}

        <h3 className="hc-display text-sm mb-2 mt-4" style={{ color: "var(--indigo)" }}>材料</h3>
        <ul className="mb-5">
          {recipe.ingredients.map((ing, i) => {
            const amt = scaledAmount(ing, recipe) * multiplier;
            const changed = ing.isWater && amt !== ing.amount * multiplier;
            return (
              <li key={i} className="flex items-center justify-between py-1.5" style={{ borderBottom: "1px solid var(--line)" }}>
                <span className="text-sm flex items-center gap-1.5">
                  {ing.isWater && <Droplets size={12} style={{ color: "var(--indigo)" }} />}
                  {ing.name}
                </span>
                <span className="hc-mono text-sm" style={{ color: changed ? "var(--persimmon)" : "var(--ink)" }}>
                  {amountText(amt, ing.unit)}
                  {changed && <span className="text-xs ml-1" style={{ color: "var(--ink-soft)" }}>(通常{amountText(ing.amount * multiplier, ing.unit)})</span>}
                </span>
              </li>
            );
          })}
        </ul>

        {recipe.steps && recipe.steps.length > 0 && (
          <>
            <h3 className="hc-display text-sm mb-2 flex items-center gap-1.5" style={{ color: "var(--indigo)" }}>
              <ListOrdered size={14} /> 手順
            </h3>
            <ol className="mb-1">
              {recipe.steps.map((step, i) => (
                <li key={i} className="flex gap-2.5 py-2" style={{ borderBottom: i < recipe.steps.length - 1 ? "1px dashed var(--line)" : "none" }}>
                  <span
                    className="hc-mono flex-shrink-0 flex items-center justify-center"
                    style={{ width: 22, height: 22, borderRadius: "50%", background: "var(--surface-alt)", color: "var(--indigo-dark)", fontSize: 12, fontWeight: 700 }}
                  >
                    {i + 1}
                  </span>
                  <span className="text-sm" style={{ color: "var(--ink)" }}>{step}</span>
                </li>
              ))}
            </ol>
          </>
        )}

        {recipe.menuPath && (
          <div className="mt-4 p-3" style={{ background: "var(--surface-alt)", borderRadius: 10 }}>
            <p className="text-xs font-medium mb-1 flex items-center gap-1.5" style={{ color: "var(--indigo)" }}>
              <ChefHat size={13} /> 本体での操作
            </p>
            <p className="text-xs hc-mono" style={{ color: "var(--ink)", lineHeight: 1.7 }}>{recipe.menuPath}</p>
          </div>
        )}

        {recipe.hotCookTip && (
          <div className="mt-3 p-3 flex gap-2" style={{ background: "#FBF3E7", borderRadius: 10 }}>
            <Info size={15} style={{ color: "var(--gold)", flexShrink: 0, marginTop: 2 }} />
            <p className="text-xs" style={{ color: "var(--ink)" }}>{recipe.hotCookTip}</p>
          </div>
        )}

        <button
          className="hc-btn-gold text-sm px-3 py-2 mt-4 flex items-center gap-1.5"
          onClick={() => { setShowPlanPicker((v) => !v); setAddedMsg(""); }}
        >
          <Calendar size={14} /> この内容を今週の献立に反映する
        </button>

        {showPlanPicker && (
          <div className="mt-2 p-3" style={{ background: "var(--surface-alt)", borderRadius: 10 }}>
            <div className="flex gap-2 mb-2">
              <select
                className="hc-select text-sm px-2 py-1.5 flex-1"
                value={planDay}
                onChange={(e) => setPlanDay(Number(e.target.value))}
              >
                {DAYS.map((d, i) => (
                  <option key={i} value={i}>{d}曜日</option>
                ))}
              </select>
              <select
                className="hc-select text-sm px-2 py-1.5"
                value={planMeal}
                onChange={(e) => setPlanMeal(e.target.value)}
              >
                {MEALS.map((m) => (
                  <option key={m.key} value={m.key}>{m.label}</option>
                ))}
              </select>
            </div>
            <button className="hc-btn-primary text-sm px-4 py-1.5" onClick={confirmAddToPlan}>
              登録する
            </button>
          </div>
        )}

        {addedMsg && (
          <p className="text-xs mt-2 flex items-center gap-1" style={{ color: "var(--persimmon)" }}>
            <Check size={12} /> {addedMsg}
          </p>
        )}
      </div>
    </div>
  );
}

function OfficialBadge() {
  return (
    <span className="hc-badge-official">
      <BadgeCheck size={11} /> 公式
    </span>
  );
}

const UNIT_OPTIONS = ["g", "kg", "ml", "個", "本", "枚", "大さじ", "小さじ", "かけ", "箱", "袋", "パック", "缶", "尾", "杯", "カップ", "束", "丁", "合", "適量", "少々"];

function ImportTab({ onAddManually }) {
  return (
    <div className="hc-card p-6" style={{ maxWidth: 480 }}>
      <div className="flex items-center gap-2 mb-2">
        <Sparkles size={18} style={{ color: "var(--gold)" }} />
        <p className="hc-display text-base" style={{ color: "var(--indigo)" }}>URLからの自動取り込みは近日対応予定です</p>
      </div>
      <p className="text-sm mb-4" style={{ color: "var(--ink-soft)" }}>
        レシピサイトのURLを貼るだけで材料・手順を自動で取り込む機能を準備中です。それまでは「レシピを追加」から、材料と手順を手入力で登録してください。
      </p>
      <button className="hc-btn-gold text-sm px-4 py-2 flex items-center gap-1.5" onClick={onAddManually}>
        <Plus size={15} /> レシピを手入力で追加
      </button>
    </div>
  );
}

function AddRecipeModal({ onClose, onSave }) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("煮物");
  const [servings, setServings] = useState(4);
  const [ratio, setRatio] = useState(0.5);
  const [tip, setTip] = useState("");
  const [ingredients, setIngredients] = useState([{ name: "", amount: "", unit: "g", isWater: false }]);
  const [steps, setSteps] = useState([""]);

  function updateIng(i, field, value) {
    setIngredients((prev) => prev.map((ing, idx) => (idx === i ? { ...ing, [field]: value } : ing)));
  }
  function addRow() {
    setIngredients((prev) => [...prev, { name: "", amount: "", unit: "g", isWater: false }]);
  }
  function removeRow(i) {
    setIngredients((prev) => prev.filter((_, idx) => idx !== i));
  }
  function updateStep(i, value) {
    setSteps((prev) => prev.map((s, idx) => (idx === i ? value : s)));
  }
  function addStepRow() {
    setSteps((prev) => [...prev, ""]);
  }
  function removeStepRow(i) {
    setSteps((prev) => prev.filter((_, idx) => idx !== i));
  }
  function handleSave() {
    if (!name.trim()) return;
    const cleaned = ingredients
      .filter((ing) => ing.name.trim())
      .map((ing) => ({ ...ing, amount: parseFloat(ing.amount) || 0 }));
    onSave({
      id: "r" + Date.now(),
      name: name.trim(),
      category,
      servings: parseInt(servings) || 4,
      hotCookRatio: parseFloat(ratio) || 0.5,
      hotCookTip: tip.trim() || "様子を見ながら水の量を調整してください。",
      ingredients: cleaned,
      steps: steps.map((s) => s.trim()).filter(Boolean),
    });
  }

  return (
    <div
      className="fixed inset-0 flex items-center justify-center p-4"
      style={{ background: "rgba(38,36,32,0.5)", zIndex: 50 }}
      onClick={onClose}
    >
      <div
        className="hc-card p-5 pt-6 w-full overflow-y-auto"
        style={{ maxWidth: 480, maxHeight: "85vh" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="hc-display text-lg">新しいレシピ</h3>
          <button onClick={onClose} style={{ color: "var(--ink-soft)" }}><X size={18} /></button>
        </div>

        <label className="text-xs font-medium block mb-1" style={{ color: "var(--ink-soft)" }}>レシピ名</label>
        <input className="hc-input w-full text-sm px-3 py-2 mb-3" value={name} onChange={(e) => setName(e.target.value)} placeholder="例: 鶏の照り焼き" />

        <div className="flex gap-2 mb-3">
          <div className="flex-1">
            <label className="text-xs font-medium block mb-1" style={{ color: "var(--ink-soft)" }}>カテゴリ</label>
            <select className="hc-select w-full text-sm px-2 py-2" value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div style={{ width: 90 }}>
            <label className="text-xs font-medium block mb-1" style={{ color: "var(--ink-soft)" }}>人数</label>
            <input type="number" className="hc-input w-full text-sm px-2 py-2" value={servings} onChange={(e) => setServings(e.target.value)} />
          </div>
        </div>

        <label className="text-xs font-medium block mb-1" style={{ color: "var(--ink-soft)" }}>材料</label>
        {ingredients.map((ing, i) => (
          <div key={i} className="flex gap-1.5 mb-1.5 items-center">
            <input className="hc-input text-sm px-2 py-1.5 flex-1" placeholder="材料名" value={ing.name} onChange={(e) => updateIng(i, "name", e.target.value)} />
            <input className="hc-input text-sm px-2 py-1.5" style={{ width: 64 }} placeholder="量" value={ing.amount} onChange={(e) => updateIng(i, "amount", e.target.value)} />
            <select className="hc-select text-sm px-1 py-1.5" style={{ width: 76 }} value={ing.unit} onChange={(e) => updateIng(i, "unit", e.target.value)}>
              {UNIT_OPTIONS.map((u) => <option key={u}>{u}</option>)}
            </select>
            <label className="flex items-center gap-0.5 text-xs flex-shrink-0" title="加熱用の水はチェック">
              <input type="checkbox" checked={ing.isWater} onChange={(e) => updateIng(i, "isWater", e.target.checked)} /> 水
            </label>
            <button onClick={() => removeRow(i)} style={{ color: "var(--ink-soft)" }}><X size={14} /></button>
          </div>
        ))}
        <button className="hc-btn-ghost text-xs px-2 py-1 mb-3 flex items-center gap-1" onClick={addRow}>
          <Plus size={12} /> 材料を追加
        </button>

        <label className="text-xs font-medium block mb-1" style={{ color: "var(--ink-soft)" }}>手順(任意)</label>
        {steps.map((step, i) => (
          <div key={i} className="flex gap-1.5 mb-1.5 items-start">
            <span className="hc-mono text-xs flex-shrink-0 mt-2" style={{ color: "var(--ink-soft)" }}>{i + 1}.</span>
            <textarea
              className="hc-input text-sm px-2 py-1.5 flex-1"
              rows={1}
              placeholder="手順を入力"
              value={step}
              onChange={(e) => updateStep(i, e.target.value)}
            />
            <button onClick={() => removeStepRow(i)} style={{ color: "var(--ink-soft)" }} className="mt-1.5"><X size={14} /></button>
          </div>
        ))}
        <button className="hc-btn-ghost text-xs px-2 py-1 mb-3 flex items-center gap-1" onClick={addStepRow}>
          <Plus size={12} /> 手順を追加
        </button>

        <label className="text-xs font-medium block mb-1" style={{ color: "var(--ink-soft)" }}>
          ホットクックの水の割合 (「水」チェックの材料に掛ける倍率。0.5なら半分)
        </label>
        <input type="number" step="0.05" min="0" max="1" className="hc-input w-full text-sm px-3 py-2 mb-3" value={ratio} onChange={(e) => setRatio(e.target.value)} />

        <label className="text-xs font-medium block mb-1" style={{ color: "var(--ink-soft)" }}>ホットクックのコツ(任意)</label>
        <textarea className="hc-input w-full text-sm px-3 py-2 mb-4" rows={2} value={tip} onChange={(e) => setTip(e.target.value)} placeholder="例: 大きめに切ると煮崩れしにくい" />

        <div className="flex gap-2 justify-end">
          <button className="hc-btn-ghost text-sm px-4 py-2" onClick={onClose}>キャンセル</button>
          <button className="hc-btn-primary text-sm px-4 py-2" onClick={handleSave} disabled={!name.trim()}>保存する</button>
        </div>
      </div>
    </div>
  );
}
