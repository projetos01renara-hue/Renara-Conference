import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy, 
  onSnapshot, 
  serverTimestamp,
  getDocFromServer
} from 'firebase/firestore';
import { db, auth } from './firebase';
import { Project, OperationType, ProjectStatus } from '../types';
import { handleFirestoreError } from './error-handler';

const PROJECTS_COLLECTION = 'projects';

export const ProjectService = {
  async testConnection() {
    try {
      await getDocFromServer(doc(db, 'test', 'connection'));
    } catch (error) {
      if (error instanceof Error && error.message.includes('the client is offline')) {
        console.error("Please check your Firebase configuration.");
      }
    }
  },

  async createProject(project: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>) {
    const docRef = doc(collection(db, PROJECTS_COLLECTION));
    const newProject = {
      ...project,
      id: docRef.id,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(docRef, newProject);
      return docRef.id;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `${PROJECTS_COLLECTION}/${docRef.id}`);
    }
  },

  async updateProject(projectId: string, updates: Partial<Project>) {
    const docRef = doc(db, PROJECTS_COLLECTION, projectId);
    try {
      await updateDoc(docRef, {
        ...updates,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `${PROJECTS_COLLECTION}/${projectId}`);
    }
  },

  subscribeToProjects(callback: (projects: Project[]) => void, technicianId?: string) {
    let q = query(collection(db, PROJECTS_COLLECTION), orderBy('createdAt', 'desc'));
    
    if (technicianId) {
      q = query(collection(db, PROJECTS_COLLECTION), where('technicianId', '==', technicianId), orderBy('createdAt', 'desc'));
    }

    return onSnapshot(q, (snapshot) => {
      const projects = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Project));
      callback(projects);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, PROJECTS_COLLECTION);
    });
  },

  async getProject(projectId: string) {
    const docRef = doc(db, PROJECTS_COLLECTION, projectId);
    try {
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        return { ...docSnap.data(), id: docSnap.id } as Project;
      }
      return null;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `${PROJECTS_COLLECTION}/${projectId}`);
    }
  },

  async deleteProject(projectId: string) {
    const docRef = doc(db, PROJECTS_COLLECTION, projectId);
    try {
      await deleteDoc(docRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `${PROJECTS_COLLECTION}/${projectId}`);
    }
  }
};
