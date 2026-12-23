import { ALL_WORDS } from '../data/words';
import { speakEnglish } from '../lib/audio';
import { Volume2 } from 'lucide-react';

interface TeacherGuideProps {
  onStartGroup: (mode: 'combined' | 'group1' | 'group2' | 'mixed') => void;
}

export function TeacherGuide({ onStartGroup }: TeacherGuideProps) {
  const steps = [
    {
      num: '01',
      title: '热身听音（2 分钟）',
      desc: '在首页点击“依次听全部 4 个单词”，或让小朋友轮流上台点击礼物、蜡烛、圣诞树、蛋糕图片，建立画面与声音联结。',
    },
    {
      num: '02',
      title: '上半场：第一组 gift & candle（约 30 秒）',
      desc: '同一局 60 秒挑战自动从第一组开始。先开“提示开”熟悉拖拽抛物线；熟练后可切换“纯听力”隐藏单词文字。',
    },
    {
      num: '03',
      title: '下半场：第二组 tree & cake（无缝切换）',
      desc: '撞中礼物和蜡烛或倒计时到 0:30 时，游戏自动切到第二组！每次撞击后倒计时暂停，引导孩子大声跟读两遍完整短语再继续。',
    },
    {
      num: '04',
      title: '冲刺加分与排行榜颁奖',
      desc: '如果 1 分钟内两组都完成，剩余时间进入四词同台冲刺。每局结束保存学生名字到班级排行榜，表扬高分与发音洪亮的同学。',
    },
  ];

  return (
    <main className="mx-auto w-full max-w-[1000px] px-4 sm:px-6 py-8 space-y-8">
      <div className="space-y-2">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">
          低年级英语课堂使用指南
        </h1>
        <p className="text-base font-medium text-slate-600 max-w-2xl">
          专为小学低年级与幼儿英语课堂设计，用 10 分钟左右的趣味听音与弹弓交互巩固 4 个圣诞核心短语。
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {steps.map((s) => (
          <div
            key={s.num}
            className="rounded-3xl bg-white border border-slate-200 p-6 shadow-xs space-y-2"
          >
            <span className="font-display text-sm font-bold text-rose-700">{s.num}.</span>
            <h2 className="font-display text-xl font-bold text-slate-900">{s.title}</h2>
            <p className="text-sm leading-relaxed font-medium text-slate-600">{s.desc}</p>
          </div>
        ))}
      </div>

      <section className="rounded-3xl bg-white border border-slate-200 overflow-hidden shadow-xs">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-slate-900">本课核心词汇表</h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onStartGroup('combined')}
              className="text-xs font-bold text-rose-700 hover:underline cursor-pointer"
            >
              开始一分钟挑战
            </button>
            <span className="text-slate-300">·</span>
            <button
              type="button"
              onClick={() => onStartGroup('group1')}
              className="text-xs font-semibold text-slate-600 hover:underline cursor-pointer"
            >
              单练第一组
            </button>
            <span className="text-slate-300">·</span>
            <button
              type="button"
              onClick={() => onStartGroup('group2')}
              className="text-xs font-semibold text-slate-600 hover:underline cursor-pointer"
            >
              单练第二组
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-100 text-xs font-bold text-slate-500">
                <th className="py-3 pl-6 pr-3">组别</th>
                <th className="py-3 px-3">听音关键词</th>
                <th className="py-3 px-3">跟读完整短语</th>
                <th className="py-3 px-3">中文释义</th>
                <th className="py-3 pl-3 pr-6 text-right">试听</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ALL_WORDS.map((w) => (
                <tr key={w.id}>
                  <td className="py-3.5 pl-6 pr-3 text-slate-500 font-semibold">
                    第 {w.group} 组
                  </td>
                  <td className="py-3.5 px-3 font-display font-bold text-slate-900">
                    {w.cue}
                  </td>
                  <td className="py-3.5 px-3 font-display font-bold text-rose-700">
                    {w.fullPhrase}
                  </td>
                  <td className="py-3.5 px-3 text-slate-600">{w.zhMeaning}</td>
                  <td className="py-3.5 pl-3 pr-6 text-right">
                    <button
                      type="button"
                      onClick={() => speakEnglish(w.fullPhrase, 0.85)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <Volume2 className="h-3.5 w-3.5 text-sky-600" />
                      朗读
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
