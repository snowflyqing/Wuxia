import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || '未知异常',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Unhandled application error:', error);
  }

  private handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[100dvh] items-center justify-center bg-[#17201e] p-6 text-[#f2ebdc]">
          <div className="w-full max-w-md border border-[#cfa041]/55 bg-[#1d2826] p-6 text-center shadow-2xl">
            <h1 className="font-serif-wuxia text-2xl font-bold tracking-wider text-[#e8bd63]">
              江湖风云突变
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#f2ebdc]/80">
              游戏界面遇到了一点意外，你的本地存档不会丢失。点击下方按钮重新加载即可继续闯关。
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="mt-5 cursor-pointer border-2 border-[#8e281f] bg-[#b9382c] px-6 py-2.5 text-sm font-bold tracking-widest text-[#f2ebdc] transition-colors hover:bg-[#9f2e24]"
            >
              重新加载游戏
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
