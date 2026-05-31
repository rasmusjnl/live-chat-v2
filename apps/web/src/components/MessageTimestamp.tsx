import { exactTime, relativeTime } from "@/lib/time";

interface Props {
	createdAt: number;
	isLastInGroup: boolean;
}

const MessageTimestamp: React.FC<Props> = ({ createdAt, isLastInGroup }) => {
	return (
		<span
			className={`text-[10px] text-gray-400 cursor-default whitespace-nowrap shrink-0 ${
				isLastInGroup ? "opacity-100" : "opacity-0 group-hover:opacity-100"
			} transition-opacity`}
			title={exactTime(createdAt)}
		>
			{relativeTime(createdAt)}
		</span>
	);
};

export default MessageTimestamp;
