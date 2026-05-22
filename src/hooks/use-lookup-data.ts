import { useState, useEffect } from 'react';
import { lookupAPI } from '@/lib/itadmin-api';

export interface LookupOption {
  label: string;
  value: string;
}

// Fallback data in case API is unavailable
const FALLBACK_DEPARTMENTS: LookupOption[] = [
  { label: 'CSE (AI & ML)', value: 'CSE(AI&ML)' },
  { label: 'CSE (Data Science)', value: 'CSE(DataScience)' },
  { label: 'CSE', value: 'CSE' },
  { label: 'IT', value: 'IT' },
];
const FALLBACK_SECTIONS: LookupOption[] = [
  { label: 'Section A', value: 'A' },
  { label: 'Section B', value: 'B' },
  { label: 'Section C', value: 'C' },
  { label: 'Section D', value: 'D' },
];
const FALLBACK_YEARS: LookupOption[] = [
  { label: '1st Year', value: '1' },
  { label: '2nd Year', value: '2' },
  { label: '3rd Year', value: '3' },
  { label: '4th Year', value: '4' },
];
const FALLBACK_SEMESTERS: LookupOption[] = [
  { label: 'Sem I', value: '1' },
  { label: 'Sem II', value: '2' },
];

export function useLookupData() {
  const [departments, setDepartments] = useState<LookupOption[]>(FALLBACK_DEPARTMENTS);
  const [sections, setSections] = useState<LookupOption[]>(FALLBACK_SECTIONS);
  const [years, setYears] = useState<LookupOption[]>(FALLBACK_YEARS);
  const [semesters, setSemesters] = useState<LookupOption[]>(FALLBACK_SEMESTERS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [depts, secs, yrs, sems] = await Promise.all([
          lookupAPI.getDepartments(),
          lookupAPI.getSections(),
          lookupAPI.getYears(),
          lookupAPI.getSemesters(),
        ]);
        if (Array.isArray(depts) && depts.length > 0) setDepartments(depts);
        if (Array.isArray(secs) && secs.length > 0) setSections(secs);
        if (Array.isArray(yrs) && yrs.length > 0) setYears(yrs);
        if (Array.isArray(sems) && sems.length > 0) setSemesters(sems);
      } catch {
        // Keep fallback data
      }
      setLoaded(true);
    };
    fetchAll();
  }, []);

  return { departments, sections, years, semesters, loaded };
}

export function useLookupSubjects(department?: string, year?: string, semester?: string) {
  const [subjects, setSubjects] = useState<LookupOption[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!department || !year || !semester) {
      setSubjects([]);
      return;
    }
    const fetch = async () => {
      setLoading(true);
      try {
        const result = await lookupAPI.getSubjects(department, year, semester);
        setSubjects(Array.isArray(result) ? result : []);
      } catch {
        setSubjects([]);
      }
      setLoading(false);
    };
    fetch();
  }, [department, year, semester]);

  return { subjects, loading };
}

export function useLookupSubjectsForFilter(department?: string, year?: string, semester?: string) {
  const [subjects, setSubjects] = useState<LookupOption[]>([]);

  useEffect(() => {
    const fetch = async () => {
      try {
        const result = await lookupAPI.getSubjects(department, year, semester);
        setSubjects(Array.isArray(result) ? result : []);
      } catch {
        setSubjects([]);
      }
    };
    fetch();
  }, [department, year, semester]);

  return subjects;
}
