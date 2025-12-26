import { useState, useEffect } from "react";
import { intervalToDuration, isBefore } from "date-fns";
import { motion } from "framer-motion";

const EXPIRY_DATE = new Date("2026-02-01T15:00:00Z");

interface TimeUnit {
  value: number;
  label: string;
}

function calculateTimeLeft(): TimeUnit[] {
  const now = new Date();

  if (isBefore(EXPIRY_DATE, now)) {
    return [
      { value: 0, label: "Days" },
      { value: 0, label: "Hours" },
      { value: 0, label: "Minutes" },
      { value: 0, label: "Seconds" },
    ];
  }

  const duration = intervalToDuration({ start: now, end: EXPIRY_DATE });

  // intervalToDuration returns months/days separately, so we need to calculate total days
  const diffMs = EXPIRY_DATE.getTime() - now.getTime();
  const totalDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  return [
    { value: totalDays, label: "Days" },
    { value: duration.hours ?? 0, label: "Hours" },
    { value: duration.minutes ?? 0, label: "Minutes" },
    { value: duration.seconds ?? 0, label: "Seconds" },
  ];
}

export function ReservationCountdown() {
  const [timeLeft, setTimeLeft] = useState<TimeUnit[]>(calculateTimeLeft());
  const [isExpired, setIsExpired] = useState(isBefore(EXPIRY_DATE, new Date()));

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      if (isBefore(EXPIRY_DATE, now)) {
        setIsExpired(true);
        clearInterval(timer);
      } else {
        setTimeLeft(calculateTimeLeft());
      }
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  if (isExpired) {
    return (
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="text-center"
      >
        <h2 className="font-display text-2xl md:text-3xl text-red-400 text-glow-red">
          Reservations have expired
        </h2>
      </motion.div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <motion.p
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-sm md:text-base text-muted-foreground tracking-wider uppercase"
      >
        Reservations Expire In
      </motion.p>

      <div className="flex gap-3 md:gap-4">
        {timeLeft.map((unit, index) => (
          <motion.div
            key={unit.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="flex flex-col items-center"
          >
            <div className="glass-panel rounded-xl px-3 py-3 md:px-5 md:py-4 min-w-[60px] md:min-w-[80px] relative overflow-hidden group">
              <div className="absolute inset-0 bg-gradient-to-t from-emerald-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

              <motion.span
                key={unit.value}
                initial={{ y: -10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                className="font-mono text-2xl md:text-4xl font-bold text-white block text-center relative z-10"
              >
                {String(unit.value).padStart(2, "0")}
              </motion.span>
            </div>

            <span className="text-[10px] md:text-xs text-muted-foreground mt-2 tracking-widest uppercase">
              {unit.label}
            </span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
