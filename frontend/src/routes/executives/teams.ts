// Every executive team, the latest first, as the School of Mathematics and Statistics lists them:
// https://www.unsw.edu.au/science/our-schools/maths/student-life-resources/student-societies/cpmsoc

/** A role and everyone who held it. */
type Role = [role: string, people: string[]];
export interface Team { year: number; executive: Role[]; directors: Role[]; photo?: { src: string; alt: string; width: number; height: number } }

export const teams: Team[] = [
	{
		year: 2026,
		executive: [
			['Co-Presidents', ['Esther Djaidiguna', 'Freddie Lu']],
			['Secretary', ['Jerry Li']],
			['Treasurer', ['Alex Gao']],
			['Arc Delegate', ['Cali Tsoi']],
			['Welfare Officer', ['Andrea Kuchuk']]
		],
		directors: [
			['Programming', ['Austin Song', 'Susan He']],
			['Mathematics', ['Brendan Mabbutt', 'Kevin Du']],
			['Competitions', ['Naman Doshi', 'Joshua Li']],
			['Socials', ['Jackson Wang', 'Andy Huang', 'Zitian Qin']],
			['Marketing', ['Alexander Clancy', 'Natalie Chen', 'Selina Li']],
			['Careers', ['Laith Alani', 'Inuka Amaratunga']],
			['Infrastructure', ['Patrick', 'Oscar Pritchard']]
		]
	},
	{
		year: 2025,
		executive: [
			['Co-Presidents', ['Andrea Kuchuk', 'Kyle Zhang']],
			['Secretary', ['Bryn Schwarzl']],
			['Treasurer', ['Alex Gao']],
			['Arc Delegate', ['Andy Huang']],
			['Welfare Officer', ['Dragon Fan']]
		],
		directors: [
			['Programming', ['Yiheng You', 'Bharat Singla']],
			['Mathematics', ['Smit Shilpatul', 'Juan Lucas Callo']],
			['Competitions', ['Frank Zhang', 'Jerry Li']],
			['Socials', ['Cali Tsoi', 'Jack Rao']],
			['Marketing', ['Esther Djaidiguna']],
			['Creative', ['Larissa Yip']],
			['Careers', ['Freddie Lu', 'Kate Law']],
			['Infrastructure', ['Isaac Kim', 'Fritz Rehde']]
		]
	},
	{
		year: 2024,
		executive: [
			['Co-Presidents', ['Frank Zhang', 'Larissa Yip']],
			['Secretary', ['Jessica Xu']],
			['Treasurer', ['Ryan Ong']],
			['Arc Delegate', ['Andy Huang']],
			['Grievance, EDI Officer', ['Auston Yang']]
		],
		directors: [
			['Programming', ['Freddie Lu', 'Kyle Zhang']],
			['Mathematics', ['Otto Dominique Ohis', 'Smit Shilpatul']],
			['Competitions', ['Ashley Clayton', 'Isaiah Iliffe']],
			['Socials', ['Andrea Kuchuk', 'Mingyuan Xu', 'Owen Ni']],
			['Marketing', ['Kaelan Nah', 'Zhenyu Shen', 'Zitian Qin']],
			['Careers', ['Robbie Parton', 'Alice Shang']],
			['Infrastructure', ['Cyril Vivek Subramanian']]
		]
	},
	{
		year: 2023,
		executive: [
			['Co-Presidents', ['Ryan Ong', 'Isaiah Iliffe']],
			['Secretary', ['Gordon Ye']],
			['Treasurer', ['Jessica Xu']],
			['Arc Delegate', ['Joseph Luo']],
			['Grievance Officer', ['William Gong']],
			['Equity, Diversity and Inclusion Officer', ['Sarthak Sahoo']]
		],
		directors: [
			['Programming', ['Ameya Deshpande', 'Laeeque Jamdar']],
			['Mathematics', ['Cyril Subramanian', 'Zac Petersen']],
			['Publications', ['David Zhou', 'George Kwong', 'Patrick Moore']],
			['Marketing', ['Anna Cheung', 'Belinda Wang', 'Larissa Yip']],
			['Infrastructure', ['Evan Williams', 'Lewis Cullen']],
			['Socials', ['Frank Zhang', 'Oden Petersen']],
			['Careers', ['Waleed Shahid', 'Sean Sun']]
		]
	},
	{
		year: 2022,
		executive: [
			['President', ['Angus Ritossa']],
			['Vice President', ['Isaiah Iliffe']],
			['Secretary & Arc Delegate', ['Joseph Luo']],
			['Treasurer', ['Matthew Winfred']],
			['Grievance Officer', ['Oden Petersen']]
		],
		directors: [
			['Mathematics', ['Gordon Ye', 'Sarthak Sahoo']],
			['Programming', ['Patrick Moore', 'Ryan Ong']],
			['Events', ['Jessica Xu', 'William Gong']]
		]
	},
	{
		year: 2021,
		executive: [
			['President', ['Jeffrey Yang']],
			['Vice President', ['Dallas Yan']],
			['Treasurer', ['Tom Nguyen']],
			['Secretary', ['Ricky Liu']],
			['Arc Delegate', ['Kevin Zhu']],
			['Grievance Officer', ['Nathan Lee']]
		],
		directors: [
			['Education', ['Isaiah Iliffe', 'Joseph Luo', 'Oden Petersen', 'Angus Ritossa']],
			['Marketing', ['Cathy Cam', 'Vithushan Gandhiji']]
		]
	}
];
