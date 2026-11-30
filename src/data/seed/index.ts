/** Seed data for the demo. Everything dated is generated relative to a "now" passed in. */
export {
  SEED_HOME,
  SEED_JOB,
  SEED_PAPPA,
  SEED_PLACEMENT,
  SEED_SCHOOL,
  SEED_SCHOOL_NAME,
} from './places';
export {
  DEFAULT_SCHOOL_ID,
  SCHOOLS,
  findSchool,
  findSchoolByName,
  schoolsOffering,
  type UpperSecondarySchool,
} from './schools';
export { SEED_SUBJECTS, SUBJECT_IDS } from './subjects';
export { CONTACT_TEACHER_ROLE, SEED_TEACHERS, TEACHER_IDS } from './teachers';
export {
  SEED_PLACEMENT_NAME,
  SEED_WEEK,
  SEED_WEEKS_AHEAD,
  SEED_WEEKS_BEFORE,
  buildSeedClasses,
  buildSeedCustomEvents,
  buildSeedEvents,
  seedClassId,
  seedRangeEnd,
  seedRangeStart,
} from './timetable';
export { SEED_UNREAD_THREAD_ID, buildSeedMessages, threadIdFor } from './messages';
export { SEED_PORTFOLIO_PHOTOS, buildSeedPortfolio } from './portfolio';
export { SEED_SAVED_LISTING_IDS, buildSeedListings } from './listings';
export {
  ABSENCE_LIMIT_PERCENT,
  ABSENCE_UNIT_MINUTES,
  BREAK_KINDS,
  buildSchoolYear,
  buildSeedAbsence,
  buildSeedExams,
  easterSunday,
  isSchoolDay,
  mondayOfIsoWeek,
  nextSchoolDay,
  schoolYearStartYear,
  type ExamItem,
  type ExamKind,
  type SchoolYear,
  type SeedAbsence,
  type SubjectAbsence,
  type YearPlanItem,
  type YearPlanKind,
} from './school';
export {
  STUDIES,
  STUDY_SOURCES,
  findStudy,
  findStudySource,
  type Study,
  type StudyBasis,
  type StudyKind,
  type StudySource,
} from './studies';
export {
  SEED_OVERDUE_ASSESSMENT_ID,
  SEED_SUBMITTED_ASSESSMENT_ID,
  buildSeedAssessments,
} from './assessments';
