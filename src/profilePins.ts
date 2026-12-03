import * as SecureStore from "expo-secure-store";

const teacherKey = "teacher.pin";
const studentKey = (id: string) => `student.${id}.pin`;

export const validPin = (pin: string) => /^\d{6}$/.test(pin);
export const readTeacherPin = () => SecureStore.getItem(teacherKey);
export const saveTeacherPin = (pin: string) => SecureStore.setItem(teacherKey, pin);
export const readStudentPin = (id: string) => SecureStore.getItem(studentKey(id));
export const saveStudentPin = (id: string, pin: string) => SecureStore.setItem(studentKey(id), pin);
