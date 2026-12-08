
import {
  collection,
  getDocs,
  getFirestore,
  query,
  where,
} from '@react-native-firebase/firestore';

export const getAvailableFruits = async () => {
  console.log('Firestore function checks:', {
    getFirestore: typeof getFirestore,
    collection: typeof collection,
    getDocs: typeof getDocs,
    query: typeof query,
    where: typeof where,
  });

  try {
    const db = getFirestore();

    const fruitsQuery = query(
      collection(db, 'fruits'),
      where('available', '==', true),
    );

    const snapshot = await getDocs(fruitsQuery);

    return snapshot.docs.map(document => {
      const data = document.data();

      return {
        ...data,
        id: document.id,
        name: typeof data.name === 'string' ? data.name.trim() : '',
      };
    });
  } catch (error) {
    console.error('getAvailableFruits failed:', error);
    throw error;
  }
};
