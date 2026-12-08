
import firestore from '@react-native-firebase/firestore';

export const fetchFruits = async () => {
  try {
    const snapshot = await firestore()
      .collection('fruits')
      .get();

    const fruitList = snapshot.docs.map(doc => ({
      ...doc.data(),
      id: doc.id,
    }));

    console.log('Fruits fetched successfully:', fruitList.length);

    return fruitList;
  } catch (error) {
    console.error('Firestore fetch error:', error);
    throw error;
  }
};
