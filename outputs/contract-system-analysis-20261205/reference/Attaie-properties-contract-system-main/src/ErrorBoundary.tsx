import React from 'react';

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: React.ErrorInfo | null;
}

export class ErrorBoundary extends React.Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  public componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
    (this as any).setState({ error, errorInfo });
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 font-sans" dir="rtl">
          <div className="max-w-md w-full bg-white rounded-2xl shadow-xl border border-red-100 p-6 space-y-4 text-right">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto sm:mx-0">
              ⚠️
            </div>
            <h2 className="text-lg font-black text-slate-900">خطایی در اجرای بخش نمایشی رخ داد</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              سیستم با یک خطای غیرمنتظره مواجه شد. لطفاً صفحه را رفرش کنید یا برای راهنمایی با پشتیبانی املاک عطایی تماس بگیرید.
            </p>
            {this.state.error && (
              <div className="bg-red-50 text-red-800 text-[11px] p-3 rounded-xl font-mono overflow-auto max-h-32">
                {this.state.error.toString()}
              </div>
            )}
            <div className="pt-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="w-full py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer"
              >
                بارگذاری مجدد برنامه (Refresh)
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (this as any).props.children;
  }
}
