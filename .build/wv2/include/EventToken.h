/* 最小替身：Windows SDK 里的 eventtoken.h 只定义这一个结构，
   mingw 没带，WebView2.h 又非要它。 */
#ifndef __eventtoken_h__
#define __eventtoken_h__
typedef struct EventRegistrationToken {
    __int64 value;
} EventRegistrationToken;
#endif
