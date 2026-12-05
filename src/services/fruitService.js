
import {
  collection,
  getDocs,
  getFirestore,
  query,
  where,
} from '@react-native-firebase/firestore';

export const getAvailableFruits = async () => {
  const db = getFirestore();

  const fruitsQuery = query(
    collection(db, 'fruits'),
    where('available', '==', true),
  );

  const snapshot = await getDocs(fruitsQuery);

  const fruitList = snapshot.docs.map(document => {
    const data = document.data();

    return {
      ...data,
      id: document.id,
      name: typeof data.name === 'string' ? data.name.trim() : '',
    };
  });

  return fruitList;
};
