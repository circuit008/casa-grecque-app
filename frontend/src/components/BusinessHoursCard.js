import { useLang } from '../context/LangContext';

export default function BusinessHoursCard({
  compact = false,
  showCutoff = true,
  testId = 'business-hours',
}) {
  const { t } = useLang();
  const rows = [
    ['hoursWeekdays', 'hoursWeekdayTime'],
    ['hoursWeekend', 'hoursWeekendTime'],
    ['hoursMonday', 'hoursClosed'],
  ];

  return (
    <section
      data-testid={testId}
      className={compact ? 'mt-3 border-t border-[#EBE0C8] pt-3' : 'rounded-xl border border-[#EBE0C8] bg-[#FBF7F0] p-3'}
    >
      <h3 className="text-xs font-bold text-[#1F1A15]">{t('hoursTitle')}</h3>
      <table className="mt-1.5 w-full table-fixed text-xs">
        <tbody>
          {rows.map(([dayKey, timeKey]) => (
            <tr key={dayKey} className="border-b border-[#EBE0C8]/70 last:border-0">
              <th scope="row" className="w-1/2 py-1 text-left font-medium text-[#6B6154]">
                {t(dayKey)}
              </th>
              <td className={`py-1 text-right font-semibold ${timeKey === 'hoursClosed' ? 'text-[#8B1E2B]' : 'text-[#1F1A15]'}`}>
                {t(timeKey)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {showCutoff && (
        <p className="mt-2 text-[11px] leading-relaxed text-[#6B6154]">{t('onlineCutoff')}</p>
      )}
    </section>
  );
}
