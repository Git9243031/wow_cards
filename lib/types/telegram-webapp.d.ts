// Telegram WebApp SDK global type declaration
interface Window {
  Telegram?: {
    WebApp: {
      ready: () => void
      expand: () => void
      close: () => void
      initData: string
      initDataUnsafe: {
        user?: {
          id: number
          first_name: string
          last_name?: string
          username?: string
          language_code?: string
          photo_url?: string
          is_premium?: boolean
        }
        start_param?: string
      }
      colorScheme: 'light' | 'dark'
      themeParams: Record<string, string>
      isExpanded: boolean
      viewportHeight: number
      viewportStableHeight: number
      MainButton: {
        text: string
        show: () => void
        hide: () => void
        onClick: (fn: () => void) => void
      }
      BackButton: {
        show: () => void
        hide: () => void
        onClick: (fn: () => void) => void
      }
    }
  }
}
