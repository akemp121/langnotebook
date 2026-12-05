import { useCallback } from 'react';
import { BackHandler, Platform } from 'react-native';
import { router, useFocusEffect, type Href } from 'expo-router';

const LESSON_LIST_ROUTE = '/' satisfies Href;

export function returnToLessonList(): void {
  router.dismissTo(LESSON_LIST_ROUTE);
}

export function useLessonBackNavigation(beforeBack?: () => void | Promise<void>): () => void {
  const cleanupAndReturn = useCallback(async () => {
    try { await beforeBack?.(); }
    catch { /* Navigation must remain available if temporary-file cleanup fails. */ }
    finally { returnToLessonList(); }
  }, [beforeBack]);
  const goBack = beforeBack ? cleanupAndReturn : returnToLessonList;
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'android') {
        return undefined;
      }

      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        void goBack();
        return true;
      });

      return () => subscription.remove();
    }, [goBack]),
  );

  return goBack;
}
