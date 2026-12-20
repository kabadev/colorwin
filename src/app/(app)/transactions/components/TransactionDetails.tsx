import { formatDate, formatTime, formatAmount } from "@/lib/utils";

interface TransactionDetailsProps {
  transaction: {
    _id?: string;
    transactionId?: string;
    externalId?: string;
    type: "recharge" | "withdraw";
    status?: string;
    failureReason?: string;
    amount: number;
    mobile: string;
    createdAt: string;
  };
}

const TransactionDetails = ({ transaction }: TransactionDetailsProps) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div>
        <h2 className="mb-2 font-bold text-sm border-b mr-3">
          Transaction Details
        </h2>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="font-semibold">Reference ID:</span>
            <span className="font-mono text-xs">
              {transaction.externalId || transaction.transactionId || transaction._id}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="font-semibold">Type:</span>
            <span className="capitalize">{transaction.type}</span>
          </div>
          {transaction.status && (
            <div className="flex justify-between">
              <span className="font-semibold">Status:</span>
              <span className="capitalize">{transaction.status}</span>
            </div>
          )}
          {transaction.failureReason && (
            <div className="flex justify-between text-red-600">
              <span className="font-semibold">Reason:</span>
              <span>{transaction.failureReason}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="font-semibold">Amount:</span>
            <span
              className={
                transaction.type === "recharge"
                  ? "text-green-600"
                  : "text-blue-600"
              }
            >
              {formatAmount(transaction.amount)}
            </span>
          </div>
        </div>
      </div>
      <div>
        <h2 className="mb-2 font-bold text-sm border-b mr-3">
          Additional Info
        </h2>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="font-semibold">Mobile:</span>
            <span>{transaction.mobile}</span>
          </div>
          <div className="flex justify-between">
            <span className="font-semibold">Date:</span>
            <span>{formatDate(transaction.createdAt)}</span>
          </div>
          <div className="flex justify-between">
            <span className="font-semibold">Time:</span>
            <span>{formatTime(transaction.createdAt)}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TransactionDetails;
