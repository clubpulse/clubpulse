// Ask my coach is off unless COACH_CHAT_ENABLED=true. Kept out of the route file because a Next route module may export only HTTP handlers.
export const coachChatOpen = () => process.env.COACH_CHAT_ENABLED === 'true';
