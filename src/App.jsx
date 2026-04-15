import React, { useState, useEffect, useMemo } from "react";
import {
  Sun,
  Moon,
  Brain,
  Info,
  CheckCircle2,
  Dumbbell,
  Coffee,
  Wind,
  AlertCircle,
  Activity,
  Award,
  Bell,
  Sparkles,
  RefreshCw,
  ShieldCheck,
  User,
} from "lucide-react";

const App = () => {
  const [activeTab, setActiveTab] = useState("intro");
  const [time, setTime] = useState(7);
  const [difficulty, setDifficulty] = useState(1);
  const [userType, setUserType] = useState("office");
  const [breathingMode, setBreathingMode] = useState("box"); // box, relax, energy
  const [breathPhase, setBreathPhase] = useState("Вдох");
  const [breathingActive, setBreathingActive] = useState(false);
  const [completedDates, setCompletedDates] = useState([]);
  const [workoutHistory, setWorkoutHistory] = useState([]);
  const [weeklyGoal, setWeeklyGoal] = useState(5);
  const [userName, setUserName] = useState("Данил");
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [reminderTime, setReminderTime] = useState("07:00");

  const todayKey = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const todayDone = completedDates.includes(todayKey);

  const handleTimeChange = (event) => {
    const value = Number.parseFloat(event.target.value);
    if (!Number.isNaN(value)) {
      setTime(value);
    }
  };

  useEffect(() => {
    const savedState = localStorage.getItem("biohack-morning-state");
    if (!savedState) return;

    try {
      const parsed = JSON.parse(savedState);
      if (Array.isArray(parsed.completedDates)) setCompletedDates(parsed.completedDates);
      if (Array.isArray(parsed.workoutHistory)) setWorkoutHistory(parsed.workoutHistory);
      if (typeof parsed.weeklyGoal === "number") setWeeklyGoal(parsed.weeklyGoal);
      if (typeof parsed.userName === "string") setUserName(parsed.userName);
      if (typeof parsed.reminderEnabled === "boolean") setReminderEnabled(parsed.reminderEnabled);
      if (typeof parsed.reminderTime === "string") setReminderTime(parsed.reminderTime);
    } catch {
      // Ignore corrupted local storage data.
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(
      "biohack-morning-state",
      JSON.stringify({
        completedDates,
        workoutHistory,
        weeklyGoal,
        userName,
        reminderEnabled,
        reminderTime,
      }),
    );
  }, [completedDates, workoutHistory, weeklyGoal, userName, reminderEnabled, reminderTime]);

  // Симуляция дыхательного цикла
  useEffect(() => {
    let interval;
    if (activeTab === "recovery" && breathingActive) {
      interval = setInterval(() => {
        setBreathPhase((prevPhase) => {
          const nextTick = Date.now();
          const config = {
            box: { cycle: 16, phases: ["Вдох", "Задержка", "Выдох", "Задержка"], step: 4 },
            relax: { cycle: 19, phases: ["Вдох", "Задержка", "Выдох"], step: [4, 7, 8] },
          };

          if (breathingMode === "box") {
            const phaseIdx = Math.floor((Math.floor(nextTick / 1000) % 16) / 4);
            return config.box.phases[phaseIdx];
          } else {
            const val = Math.floor(nextTick / 1000) % 19;
            if (val < 4) return "Вдох (4с)";
            if (val < 11) return "Задержка (7с)";
            return "Выдох (8с)";
          }
          return prevPhase;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [activeTab, breathingMode, breathingActive]);

  const hormoneData = useMemo(() => {
    const cortisol = Math.min(100, Math.max(20, (time - 5) * 20));
    const melatonin = Math.max(0, 100 - (time - 5) * 25);
    return { cortisol, melatonin };
  }, [time]);

  const weekDates = useMemo(() => {
    const base = new Date();
    const day = base.getDay();
    const mondayOffset = day === 0 ? -6 : 1 - day;
    const monday = new Date(base);
    monday.setDate(base.getDate() + mondayOffset);

    const formatter = new Intl.DateTimeFormat("ru-RU", { weekday: "short" });
    return Array.from({ length: 7 }, (_, idx) => {
      const date = new Date(monday);
      date.setDate(monday.getDate() + idx);
      const key = date.toISOString().slice(0, 10);
      return {
        key,
        label: formatter.format(date),
        dayNumber: date.getDate(),
        done: completedDates.includes(key),
      };
    });
  }, [completedDates]);

  const completedThisWeek = weekDates.filter((d) => d.done).length;
  const progressPct = Math.min(100, Math.round((completedThisWeek / weeklyGoal) * 100));
  const totalWorkouts = completedDates.length;

  const currentStreak = useMemo(() => {
    let streak = 0;
    const cursor = new Date();
    while (true) {
      const key = cursor.toISOString().slice(0, 10);
      if (!completedDates.includes(key)) break;
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
  }, [completedDates]);

  const monthMatrix = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const first = new Date(year, month, 1);
    const startDay = first.getDay() === 0 ? 6 : first.getDay() - 1;
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const days = [];
    for (let i = 0; i < startDay; i += 1) days.push(null);
    for (let d = 1; d <= daysInMonth; d += 1) {
      const date = new Date(year, month, d);
      const key = date.toISOString().slice(0, 10);
      days.push({ key, day: d, done: completedDates.includes(key) });
    }
    while (days.length % 7 !== 0) days.push(null);
    return {
      title: new Intl.DateTimeFormat("ru-RU", { month: "long", year: "numeric" }).format(now),
      days,
    };
  }, [completedDates]);

  const historyByType = useMemo(() => {
    return workoutHistory.reduce((acc, item) => {
      acc[item.type] = (acc[item.type] ?? 0) + 1;
      return acc;
    }, {});
  }, [workoutHistory]);

  const toggleTodayWorkout = () => {
    const alreadyDone = completedDates.includes(todayKey);

    setCompletedDates((prev) => {
      if (prev.includes(todayKey)) {
        return prev.filter((date) => date !== todayKey);
      }
      return [...prev, todayKey];
    });

    setWorkoutHistory((prev) => {
      if (alreadyDone) {
        return prev.filter((entry) => entry.date !== todayKey);
      }
      const currentExercise = exercises[difficulty - 1];
      return [
        ...prev,
        {
          date: todayKey,
          type: currentExercise.type,
          title: currentExercise.name,
          level: difficulty,
          minutes: 6 + difficulty * 2,
        },
      ];
    });
  };

  const exercises = [
    {
      level: 1,
      name: "Соматическая нейро-активация",
      type: "В постели",
      instructions: [
        "Медленные перекаты головы: Лежа на спине, плавно поворачивайте голову вправо и влево, чувствуя натяжение мышц шеи.",
        "Пандикуляция: Потянитесь всем телом, напрягая мышцы на вдохе и полностью расслабляя на выдохе (как кошка).",
        "Тазовые часы: Мягко наклоняйте таз вперед и назад, прижимая поясницу к кровати.",
      ],
      benefit: "Пробуждает проприоцепцию",
    },
    {
      level: 2,
      name: "Стимуляция Vagus (Блуждающего нерва)",
      type: "Нейро-баланс",
      instructions: [
        "Полоскание горла: Сделайте глоток воды и активно полощите горло 30-60 секунд (стимулирует мышцы гортани).",
        "Массаж ушных раковин: Мягко разотрите внутреннюю часть уха, где проходят ветви блуждающего нерва.",
        "Упражнение 'Саламандра': Глядя прямо перед собой, переведите только взгляд в крайнее правое положение до появления зевка.",
      ],
      benefit: "Снижает утреннюю тревожность",
    },
    {
      level: 3,
      name: "Динамическая мобильность",
      type: "Суставы",
      instructions: [
        "Кошка-Корова: Стоя на четвереньках, чередуйте прогиб и округление спины, синхронизируя с дыханием.",
        "Выпады с ротацией: Сделайте шаг вперед, опустите колено и разверните корпус в сторону передней ноги.",
        "Круги руками: Большие вращения в плечевых суставах для раскрытия грудного отдела.",
      ],
      benefit: "Устраняет скованность после сна",
    },
    {
      level: 4,
      name: "Метаболический взрыв (HIIT)",
      type: "Энергия+",
      instructions: [
        "Берпи (адаптированные): Плавный переход в планку, отжимание и прыжок вверх (30 секунд).",
        "Скалолаз: В позиции планки быстро подтягивайте колени к груди, удерживая спину ровно.",
        "Приседания с выпрыгиванием: Взрывное движение вверх для активации крупнейших мышц тела.",
      ],
      benefit: "Запускает жиросжигание на 24 часа",
    },
  ];

  return (
    <div className="min-h-screen bg-zinc-50 pb-20 font-sans text-zinc-900">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-zinc-200 bg-white/90 backdrop-blur-lg">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <div className="rounded-lg bg-emerald-500 p-1.5 text-white">
              <Sun size={20} />
            </div>
            <span className="text-lg font-bold uppercase tracking-tight">BioHack Morning</span>
          </div>
          <nav className="hidden gap-6 text-sm font-medium md:flex">
            {[
              { id: "intro", label: "Наука", icon: <Activity size={14} /> },
              { id: "exercises", label: "Практика", icon: <Dumbbell size={14} /> },
              { id: "progress", label: "Прогресс", icon: <Award size={14} /> },
              { id: "recovery", label: "Заминка/Дыхание", icon: <Wind size={14} /> },
              { id: "tips", label: "Советы", icon: <Info size={14} /> },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 transition ${
                  activeTab === tab.id
                    ? "font-bold text-emerald-600"
                    : "text-zinc-500 hover:text-zinc-800"
                }`}
              >
                {tab.icon} {tab.label}
              </button>
            ))}
          </nav>
          <div className="flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700">
            <User size={14} /> {userName}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-8">
        {/* Intro Section */}
        {activeTab === "intro" && (
          <div className="animate-in space-y-10 fade-in duration-500">
            <div className="space-y-4 text-center">
              <h1 className="text-4xl font-black md:text-5xl">
                Хронобиология <span className="text-emerald-500">Успеха</span>
              </h1>
              <p className="mx-auto max-w-xl text-lg text-zinc-500">
                Управляйте своими гормонами через правильное время активности.
              </p>
            </div>

            <div className="rounded-[2.5rem] border border-zinc-100 bg-white p-8 shadow-xl">
              <div className="grid items-center gap-12 md:grid-cols-2">
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xl font-bold">Ваше время пробуждения:</h3>
                    <span className="text-3xl font-bold font-mono text-emerald-500">{time}:00</span>
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="10"
                    step="0.5"
                    value={time}
                    onInput={handleTimeChange}
                    onChange={handleTimeChange}
                    aria-label="Время пробуждения"
                    className="h-3 w-full cursor-pointer appearance-none rounded-lg bg-zinc-200 accent-emerald-500"
                  />
                  <div className="space-y-4">
                    <div className="rounded-2xl bg-emerald-50 p-4">
                      <div className="mb-2 flex justify-between text-sm font-bold text-emerald-800">
                        <span>Кортизол (Драйв)</span>
                        <span>{Math.round(hormoneData.cortisol)}%</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-emerald-200">
                        <div
                          className="h-full bg-emerald-500 transition-all"
                          style={{ width: `${hormoneData.cortisol}%` }}
                        ></div>
                      </div>
                    </div>
                    <div className="rounded-2xl bg-lime-50 p-4">
                      <div className="mb-2 flex justify-between text-sm font-bold text-lime-800">
                        <span>Мелатонин (Сон)</span>
                        <span>{Math.round(hormoneData.melatonin)}%</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-lime-200">
                        <div
                          className="h-full bg-lime-500 transition-all"
                          style={{ width: `${hormoneData.melatonin}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="space-y-4 rounded-3xl bg-zinc-900 p-6 text-white">
                  <h4 className="flex items-center gap-2 font-bold text-lime-400">
                    <ShieldCheck size={18} /> Почему это важно?
                  </h4>
                  <p className="text-sm leading-relaxed text-slate-300">
                    {time < 7
                      ? "В ранние часы тело еще находится под влиянием мелатонина. Рекомендуется мягкая мобильность без резких движений."
                      : time < 9
                        ? "Пик кортизола! Идеальное окно для интенсивных нагрузок (Уровень 3-4), которые разгонят метаболизм."
                        : "Биологическое утро завершается. Сделайте акцент на лимфодренаж и работу с осанкой перед рабочим днем."}
                  </p>
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <div className="rounded-xl bg-white/5 p-3 text-center">
                      <div className="text-xs text-slate-400">Пульс покоя</div>
                      <div className="text-lg font-bold">-5-8%</div>
                    </div>
                    <div className="rounded-xl bg-white/5 p-3 text-center">
                      <div className="text-xs text-slate-400">Фокус мозга</div>
                      <div className="text-lg font-bold">+25%</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Exercises Section */}
        {activeTab === "exercises" && (
          <div className="animate-in space-y-8 slide-in-from-right duration-500">
            <div className="flex flex-col items-center gap-6">
              <div className="text-center">
                <h2 className="text-3xl font-bold">Лестница Прогрессии</h2>
                <p className="text-zinc-500">Двигайтесь от простого к сложному</p>
              </div>
              <div className="flex w-full max-w-lg items-center gap-1.5 rounded-2xl border border-zinc-200 bg-white p-1.5 shadow-sm">
                {[1, 2, 3, 4].map((lvl) => (
                  <button
                    key={lvl}
                    onClick={() => setDifficulty(lvl)}
                    className={`flex-1 rounded-xl py-3 text-sm font-bold transition ${
                      difficulty === lvl
                        ? "bg-emerald-500 text-white shadow-md"
                        : "text-zinc-500 hover:bg-zinc-100"
                    }`}
                  >
                    Уровень {lvl}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-hidden rounded-[2.5rem] border border-zinc-100 bg-white shadow-xl">
              <div className="h-full grid md:grid-cols-5">
                <div className="flex flex-col justify-between bg-zinc-900 p-10 text-white md:col-span-2">
                  <div>
                    <span className="rounded-full bg-emerald-500 px-3 py-1 text-xs font-black uppercase tracking-widest">
                      {exercises[difficulty - 1].type}
                    </span>
                    <h3 className="mb-4 mt-6 text-4xl font-black">{exercises[difficulty - 1].name}</h3>
                    <div className="mb-8 flex items-center gap-2 font-bold text-lime-400">
                      <CheckCircle2 size={18} /> {exercises[difficulty - 1].benefit}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                    <p className="mb-2 text-xs font-bold uppercase text-slate-400">Рекомендация</p>
                    <p className="text-sm italic text-slate-300">
                      "Выполняйте этот цикл 3-5 минут для достижения эффекта нейро-активации."
                    </p>
                  </div>
                </div>
                <div className="bg-white p-10 md:col-span-3">
                  <h4 className="mb-6 flex items-center gap-2 text-xl font-bold">
                    <Activity className="text-emerald-500" /> Инструкция по выполнению
                  </h4>
                  <div className="space-y-6">
                    {exercises[difficulty - 1].instructions.map((step, idx) => (
                      <div key={idx} className="group flex gap-4">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-sm font-bold text-zinc-500 transition group-hover:bg-emerald-100 group-hover:text-emerald-700">
                          {idx + 1}
                        </div>
                        <p className="leading-relaxed text-zinc-600">{step}</p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-8 border-t border-zinc-100 pt-6">
                    <button
                      type="button"
                      onClick={toggleTodayWorkout}
                      className={`inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold transition ${
                        todayDone
                          ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
                          : "bg-emerald-500 text-white hover:bg-emerald-600"
                      }`}
                    >
                      <CheckCircle2 size={16} />
                      {todayDone ? "Тренировка за сегодня отмечена" : "Отметить тренировку как выполненную"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "progress" && (
          <div className="animate-in space-y-8 fade-in duration-500">
            <div className="grid gap-6 md:grid-cols-3">
              <div className="rounded-3xl border border-zinc-100 bg-white p-6 shadow-sm">
                <p className="text-sm text-zinc-500">Всего тренировок</p>
                <p className="mt-2 text-4xl font-black text-emerald-600">{totalWorkouts}</p>
              </div>
              <div className="rounded-3xl border border-zinc-100 bg-white p-6 shadow-sm">
                <p className="text-sm text-zinc-500">Текущая серия</p>
                <p className="mt-2 text-4xl font-black text-emerald-600">{currentStreak} дн.</p>
              </div>
              <div className="rounded-3xl border border-zinc-100 bg-white p-6 shadow-sm">
                <p className="text-sm text-zinc-500">Цель на неделю</p>
                <p className="mt-2 text-4xl font-black text-emerald-600">{weeklyGoal}</p>
              </div>
            </div>

            <div className="grid gap-8 md:grid-cols-2">
              <div className="rounded-[2rem] border border-zinc-100 bg-white p-8 shadow-sm">
                <h3 className="text-2xl font-bold">Календарь недели</h3>
                <p className="mt-2 text-sm text-zinc-500">Отмечай дни, когда тренировка выполнена.</p>
                <div className="mt-6 grid grid-cols-7 gap-2">
                  {weekDates.map((day) => (
                    <div
                      key={day.key}
                      className={`rounded-xl border p-3 text-center ${
                        day.done
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : "border-zinc-200 bg-white text-zinc-500"
                      }`}
                    >
                      <p className="text-[11px] uppercase">{day.label.replace(".", "")}</p>
                      <p className="text-lg font-bold">{day.dayNumber}</p>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={toggleTodayWorkout}
                  className={`mt-6 rounded-xl px-4 py-2 text-sm font-bold transition ${
                    todayDone
                      ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
                      : "bg-emerald-500 text-white hover:bg-emerald-600"
                  }`}
                >
                  {todayDone ? "Снять отметку за сегодня" : "Отметить тренировку за сегодня"}
                </button>
              </div>

              <div className="rounded-[2rem] bg-zinc-900 p-8 text-white shadow-sm">
                <h3 className="text-2xl font-bold">Персональные настройки</h3>
                <div className="mt-6 space-y-5">
                  <label className="block">
                    <span className="mb-2 block text-sm text-zinc-300">Имя</span>
                    <input
                      value={userName}
                      onChange={(event) => setUserName(event.target.value.slice(0, 24))}
                      className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-3 py-2 text-white outline-none focus:border-emerald-400"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-2 block text-sm text-zinc-300">
                      Цель на неделю: {weeklyGoal} тренировок
                    </span>
                    <input
                      type="range"
                      min="3"
                      max="7"
                      step="1"
                      value={weeklyGoal}
                      onChange={(event) => setWeeklyGoal(Number(event.target.value))}
                      className="w-full accent-emerald-400"
                    />
                  </label>
                </div>

                <div className="mt-8">
                  <div className="mb-2 flex justify-between text-sm text-zinc-300">
                    <span>Прогресс недели</span>
                    <span>{progressPct}%</span>
                  </div>
                  <div className="h-3 overflow-hidden rounded-full bg-zinc-700">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-400 to-lime-400 transition-all"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                  <p className="mt-3 text-sm text-zinc-300">
                    Выполнено {completedThisWeek} из {weeklyGoal} тренировок на этой неделе.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid gap-8 md:grid-cols-2">
              <div className="rounded-[2rem] border border-zinc-100 bg-white p-8 shadow-sm">
                <h3 className="text-2xl font-bold">Календарь месяца</h3>
                <p className="mt-2 text-sm capitalize text-zinc-500">{monthMatrix.title}</p>
                <div className="mt-4 grid grid-cols-7 gap-2 text-center text-xs text-zinc-400">
                  {["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"].map((label) => (
                    <span key={label}>{label}</span>
                  ))}
                </div>
                <div className="mt-2 grid grid-cols-7 gap-2">
                  {monthMatrix.days.map((cell, idx) => (
                    <div
                      key={`${cell?.key ?? "empty"}-${idx}`}
                      className={`h-10 rounded-lg border text-center text-sm leading-10 ${
                        !cell
                          ? "border-transparent"
                          : cell.done
                            ? "border-emerald-200 bg-emerald-50 font-bold text-emerald-700"
                            : "border-zinc-200 bg-white text-zinc-500"
                      }`}
                    >
                      {cell ? cell.day : ""}
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-[2rem] border border-zinc-100 bg-white p-8 shadow-sm">
                <h3 className="text-2xl font-bold">История и напоминания</h3>
                <div className="mt-4 rounded-2xl bg-zinc-50 p-4">
                  <p className="mb-2 text-sm font-semibold text-zinc-700">Типы тренировок</p>
                  {Object.keys(historyByType).length === 0 ? (
                    <p className="text-sm text-zinc-500">Пока нет выполненных тренировок.</p>
                  ) : (
                    <div className="space-y-2">
                      {Object.entries(historyByType).map(([type, count]) => (
                        <div key={type} className="flex items-center justify-between text-sm">
                          <span className="text-zinc-600">{type}</span>
                          <span className="font-bold text-emerald-600">{count}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-5 rounded-2xl bg-zinc-900 p-4 text-white">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="inline-flex items-center gap-2 text-sm font-semibold">
                      <Bell size={16} /> Утреннее напоминание
                    </p>
                    <button
                      type="button"
                      onClick={() => setReminderEnabled((prev) => !prev)}
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        reminderEnabled ? "bg-emerald-500" : "bg-zinc-700"
                      }`}
                    >
                      {reminderEnabled ? "Включено" : "Выключено"}
                    </button>
                  </div>
                  <label className="text-xs text-zinc-300">Время уведомления</label>
                  <input
                    type="time"
                    value={reminderTime}
                    onChange={(event) => setReminderTime(event.target.value)}
                    className="mt-2 w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-sm text-white"
                  />
                  <p className="mt-3 text-xs text-zinc-300">
                    {reminderEnabled
                      ? `Напоминание установлено на ${reminderTime}.`
                      : "Напоминания отключены."}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Recovery & Breathing Section */}
        {activeTab === "recovery" && (
          <div className="animate-in space-y-8 zoom-in-95 duration-500">
            <div className="text-center">
              <h2 className="text-3xl font-bold">Заминка и Дыхание</h2>
              <p className="italic text-zinc-500">
                Снижаем уровень стресса и закрепляем результат тренировки
              </p>
            </div>

            <div className="grid gap-8 md:grid-cols-2">
              {/* Breathing Visualizer */}
              <div className="flex flex-col items-center rounded-[2.5rem] border border-zinc-100 bg-white p-8 shadow-xl">
                <div className="mb-8 flex gap-2 rounded-xl bg-zinc-100 p-1">
                  <button
                    onClick={() => setBreathingMode("box")}
                    className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
                      breathingMode === "box" ? "bg-white text-zinc-900 shadow" : "text-zinc-400"
                    }`}
                  >
                    Квадрат (4-4-4-4)
                  </button>
                  <button
                    onClick={() => setBreathingMode("relax")}
                    className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
                      breathingMode === "relax"
                        ? "bg-white text-zinc-900 shadow"
                        : "text-zinc-400"
                    }`}
                  >
                    Релакс (4-7-8)
                  </button>
                </div>
                <div className="mb-6 flex w-full max-w-xs items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setBreathingActive(true)}
                    className="flex-1 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-bold text-white transition hover:bg-emerald-600"
                  >
                    Запуск
                  </button>
                  <button
                    type="button"
                    onClick={() => setBreathingActive(false)}
                    className="flex-1 rounded-xl bg-zinc-200 px-4 py-2 text-sm font-bold text-zinc-700 transition hover:bg-zinc-300"
                  >
                    Стоп
                  </button>
                </div>

                <div className="relative flex h-64 w-64 items-center justify-center">
                  <div className="absolute h-full w-full animate-ping rounded-full border-4 border-emerald-500/20"></div>
                  <div
                    className={`flex h-48 w-48 flex-col items-center justify-center rounded-full bg-gradient-to-tr from-emerald-500 to-lime-400 text-white shadow-2xl transition-all duration-1000 ${
                      breathPhase.includes("Вдох") ? "scale-110" : "scale-90 opacity-80"
                    }`}
                  >
                    <Wind size={40} className="mb-2" />
                    <span className="text-xl font-black">{breathPhase}</span>
                  </div>
                </div>
                <p className="mt-8 max-w-xs text-center text-sm text-zinc-500">
                  Эта техника моментально переключает тело из режима "Бей или беги" в режим
                  "Восстановление".
                </p>
                <p className="mt-2 text-xs font-semibold text-emerald-600">
                  {breathingActive ? "Цикл запущен" : "Цикл остановлен"}
                </p>
              </div>

              {/* Cool down Exercises */}
              <div className="space-y-4">
                <h3 className="px-2 text-xl font-bold">Мини-Заминка (2 минуты)</h3>
                {[
                  {
                    title: "Заземление",
                    desc: "Встаньте босиком на пол, почувствуйте опору. Медленно перекатывайтесь с пятки на носок.",
                    icon: <Activity className="text-blue-500" />,
                  },
                  {
                    title: "Раскрытие диафрагмы",
                    desc: "Руки в замок за спиной, легкий прогиб в груди на вдохе. Расслабление на выдохе.",
                    icon: <RefreshCw size={20} className="text-green-500" />,
                  },
                  {
                    title: "Лимфодренаж",
                    desc: "Легкие постукивания кончиками пальцев по ключицам и шее для улучшения оттока лимфы.",
                    icon: <Sparkles className="text-amber-500" />,
                  },
                ].map((item, i) => (
                  <div
                    key={i}
                    className="cursor-default flex gap-4 rounded-3xl border border-zinc-100 bg-white p-5 transition hover:shadow-md"
                  >
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-zinc-50">
                      {item.icon}
                    </div>
                    <div>
                      <h4 className="font-bold">{item.title}</h4>
                      <p className="text-sm text-zinc-500">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Tips Section */}
        {activeTab === "tips" && (
          <div className="animate-in grid gap-8 fade-in duration-500 md:grid-cols-2">
            <div className="space-y-6 rounded-[2.5rem] border border-zinc-100 bg-white p-8 shadow-xl">
              <h3 className="flex items-center gap-3 text-2xl font-bold">
                <Coffee className="text-emerald-600" /> Утренние Ритуалы 2026
              </h3>
              <div className="space-y-4">
                {[
                  {
                    t: "Гидратация+",
                    d: "Стакан теплой воды с щепоткой морской соли и лимоном для электролитного баланса.",
                  },
                  {
                    t: "Утренний свет",
                    d: "10 минут дневного света в первые полчаса подавляют мелатонин и настраивают биочасы.",
                  },
                  {
                    t: "Холод",
                    d: "Завершите умывание 30 секундами ледяной воды для активации метаболизма.",
                  },
                ].map((tip, i) => (
                  <div
                    key={i}
                    className="flex gap-4 rounded-2xl border border-transparent bg-zinc-50 p-4 transition hover:border-emerald-100 hover:bg-emerald-50"
                  >
                    <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-xs font-bold text-white">
                      {i + 1}
                    </div>
                    <div>
                      <p className="text-sm font-bold">{tip.t}</p>
                      <p className="mt-1 text-xs leading-relaxed text-zinc-500">{tip.d}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative space-y-6 overflow-hidden rounded-[2.5rem] bg-zinc-900 p-8 text-white shadow-xl">
              <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-emerald-500/10 blur-3xl"></div>
              <h3 className="text-2xl font-bold">Кто вы сегодня?</h3>
              <div className="flex gap-2">
                {[
                  { id: "office", label: "Офис", icon: <Brain size={12} /> },
                  { id: "athlete45", label: "Атлет 45+", icon: <Activity size={12} /> },
                  { id: "earlyBird", label: "Соня", icon: <Moon size={12} /> },
                ].map((type) => (
                  <button
                    key={type.id}
                    onClick={() => setUserType(type.id)}
                    className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-3 text-xs font-bold transition ${
                      userType === type.id
                        ? "bg-emerald-500 text-white"
                        : "bg-white/10 text-white/50 hover:bg-white/20"
                    }`}
                  >
                    {type.icon} {type.label}
                  </button>
                ))}
              </div>

              <div className="flex gap-4 rounded-2xl border border-white/10 bg-white/5 p-6">
                <div className="shrink-0 rounded-xl bg-white p-3">
                  {userType === "office" ? (
                    <Brain className="text-blue-500" />
                  ) : userType === "athlete45" ? (
                    <Activity className="text-orange-500" />
                  ) : (
                    <Moon className="text-indigo-500" />
                  )}
                </div>
                <div>
                  <h4 className="mb-2 font-bold text-lime-400">
                    {userType === "office"
                      ? "Режим: Концентрация"
                      : userType === "athlete45"
                        ? "Режим: Долголетие"
                        : "Режим: Мягкий старт"}
                  </h4>
                  <p className="text-sm italic leading-relaxed text-slate-300">
                    {userType === "office"
                      ? "Ваш фокус — грудной отдел и шея. Уделите 2 минуты упражнению 'Кошка-Корова', чтобы избежать болей к вечеру."
                      : userType === "athlete45"
                        ? "Главное — суставы и сила. Плавные приседания и ротация таза заменят час в зале вечером."
                        : "Не спешите! Начните с соматики в постели. Телу нужно 15 минут, чтобы полностью выйти из фазы глубокого сна."}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-4">
                <AlertCircle className="shrink-0 text-emerald-400" size={18} />
                <p className="text-[10px] font-black uppercase tracking-widest text-emerald-200">
                  Безопасность прежде всего: Слушайте свое тело.
                </p>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer / Credits */}
      <footer className="mx-auto mt-20 max-w-6xl border-t border-zinc-200 px-4 pb-10 pt-8 text-center">
        <p className="text-xs font-medium uppercase tracking-widest text-zinc-400">
          BioHack Morning Encyclopedia © 2026 — Научный подход к вашему утру
        </p>
      </footer>

      {/* Mobile Nav */}
      <div className="fixed bottom-4 left-1/2 z-50 flex w-[90%] -translate-x-1/2 justify-around rounded-full border border-white/20 bg-zinc-900/90 p-2 shadow-2xl backdrop-blur-xl md:hidden">
        {[
          { id: "intro", icon: <Activity size={20} /> },
          { id: "exercises", icon: <Dumbbell size={20} /> },
          { id: "progress", icon: <Award size={20} /> },
          { id: "recovery", icon: <Wind size={20} /> },
          { id: "tips", icon: <Info size={20} /> },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-full p-3 transition ${
              activeTab === tab.id ? "bg-emerald-500 text-white" : "text-zinc-400"
            }`}
          >
            {tab.icon}
          </button>
        ))}
      </div>
    </div>
  );
};

export default App;
