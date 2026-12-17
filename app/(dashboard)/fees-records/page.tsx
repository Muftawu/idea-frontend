"use client"
import {
    PlusCircle,
    EyeIcon,
    Edit,
    BookText,
    TrashIcon,
    SearchIcon
} from "lucide-react"
import { useEffect, useRef, useState } from "react"
import {
    AcademicFeesRecordSchemaT,
    ClassRoomSchemaT,
    ClassSubjectGroupT,
    StudentSchemaT,
    SubjectStatsSchemaT
} from "@/lib/schemas"
import {
    Input,
    Select,
    SelectItem,
    Button,
    Alert,
    NumberInput
} from "@heroui/react";
import {
    Modal,
    ModalContent,
    ModalHeader,
    ModalBody,
    ModalFooter,
    useDisclosure,
} from "@heroui/react";
import { Separator } from "@/components/ui/separator"
import {
    BaseErrMsg,
    BaseRequestHeaders,
    capitalize,
    ClassGroups,
    DefaultSubjectScoreOptions,
    dynamicFormUpdates,
    getSubjectGroupScoreOptions
} from "@/lib/utils"
import { toast } from "react-toastify"
import { useRouter } from "next/navigation"
import { Spinner } from "@heroui/react"
import { Card, CardHeader, CardBody, CardFooter, Divider } from "@heroui/react";
import { FeesRecordStatistics } from "@/components/dashboard/fees-record-stats";
import { useSchoolContext } from "@/context/schoolContext";

type multiSelectFormFieldProp = {
    key?: string,
    label?: string
}

export default function FeesRecord() {

    const { isOpen, onOpen, onClose, onOpenChange } = useDisclosure();
    const [loading, setLoading] = useState<boolean>(false)
    const [modalAction, setModalAction] = useState<"view" | "add" | "delete" | "update">("view")

    // school context
    const schoolSettings = useSchoolContext()

    // student actions transition
    const [allStudents, setAllStudents] = useState<StudentSchemaT[]>([])
    const [filteredStudents, setFilteredStudents] = useState<StudentSchemaT[]>([])
    const [selectedStudent, setSelectedStudent] = useState<string>("")

    // class
    const [availableClasses, setAvailableClasses] = useState<ClassRoomSchemaT[]>([])
    const [availableClassItems, setAvailableClassItems] = useState<multiSelectFormFieldProp[]>([])
    const [selectedClass, setSelectedClass] = useState<string>("")

    // refs
    const allStudentsRef = useRef<StudentSchemaT[]>([])
    const allAcademicRecordsRef = useRef<AcademicFeesRecordSchemaT[]>([])

    // main records objects
    const [allAcademicFeeRecords, setAllAcademicFeeRecords] = useState<AcademicFeesRecordSchemaT[]>([])
    const [academicFeeRecord, setAcademicFeeRecord] = useState<AcademicFeesRecordSchemaT>({
        id: "",
        studentId: "",
        fullname: "",
        academicTerm: "",
        academicYear: "",
        amount: 0,
        description: "",
        className: "",
        classId: ""
    })

    // booleans
    const [studentFetched, setStudentFetched] = useState<boolean>(false)
    const [academicRecordsFetched, setAcademicRecordsFetched] = useState<boolean>(false)

    // search
    const [studentSearch, setStudentSearch] = useState<string>("")
    const [feeRecordSearch, setFeeRecordSearch] = useState<string>("")

    useEffect(() => {
        if (!feeRecordSearch) return
        setAllAcademicFeeRecords(prev => prev.filter(obj => obj.fullname.includes(feeRecordSearch)))
    }, [feeRecordSearch])

    // all students needed
    useEffect(() => {
        const fetchAllStudents = async () => {
            try {
                const response = await fetch(`/api/students?query=all`, {
                    headers: { ...BaseRequestHeaders },
                })
                const result = await response.json()
                if (!response.ok) {
                    setStudentFetched(false)
                    return Promise.reject(response.status)
                } else {
                    setStudentFetched(true)
                    setAllStudents(result.data)
                    allStudentsRef.current = result.data
                }
            } catch (err: any) {
                setStudentFetched(false)
            }
        }
        fetchAllStudents()
    }, [loading])

    // fetching available classes
    useEffect(() => {
        const fetchAvailableClasses = async () => {
            try {
                const response = await fetch(`/api/classes?query=all`, {
                    headers: { ...BaseRequestHeaders },
                })
                const result = await response.json()
                if (!response.ok) {
                    return Promise.reject(response.status)
                } else {
                    setAvailableClasses(result.data)
                    const items = result.data.map(({ id, name }: { id: string, name: string }) => ({ key: id, label: `${name}` }))
                    setAvailableClassItems(items)
                }
            } catch (err: any) {
            }
        }
        fetchAvailableClasses()
    }, [])


    // all academic fees record
    useEffect(() => {
        const fetchAllAcademicRecords = async () => {
            try {
                const response = await fetch(`/api/fees-records?query=all`, {
                    headers: { ...BaseRequestHeaders },
                })
                const result = await response.json()
                if (!response.ok) {
                    setAcademicRecordsFetched(false)
                    return Promise.reject(response.status)
                } else {
                    setAcademicRecordsFetched(true)
                    setAllAcademicFeeRecords(result.data)
                    allAcademicRecordsRef.current = result.data
                }
            } catch (err: any) {
                setAcademicRecordsFetched(false)
            }
        }
        fetchAllAcademicRecords()
    }, [loading])


    const handleOnFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        if (!e) return toast.warning(BaseErrMsg)
        setAcademicFeeRecord(prev => ({ ...prev, [e.target.name]: e.target.value }))
    }

    const handleOpenModal = (action: typeof modalAction, item?: AcademicFeesRecordSchemaT) => {
        if (!action) return

        if (action !== "add") {
            if (!item) return
            setAcademicFeeRecord({ ...item })
            // if (item?.scoreType === "options") {
            //     setSubjectCount(item?.subjects?.length ?? 1)
            // }
        }
        setModalAction(action)
        onOpen()
    }

    const handleOnCloseModal = () => {
        setAcademicFeeRecord({
            id: "",
            studentId: "",
            fullname: "",
            academicTerm: "",
            academicYear: "",
            amount: 0,
            description: "",
            className: "",
            classId: ""
        })
        onClose()
    }

    const handleSaveAcademicFeesRecordItem = async () => {
        if (!academicFeeRecord?.academicTerm || !academicFeeRecord.academicYear || !academicFeeRecord.fullname || !academicFeeRecord.className || !academicFeeRecord.amount) {
            toast.info("Please complete all fields")
            return
        }
        // const data = classGroupSubjectFormFieldRef.current
        // const subjects = data.map(({ value }) => (value))
        // const payload = { classSubjectGroupInfo, subjects }

        handleOnCloseModal()
        const fn = async () => {
            try {
                const response = await fetch("/api/fees-record", {
                    method: "POST",
                    headers: { ...BaseRequestHeaders },
                    body: JSON.stringify(academicFeeRecord)
                })
                if (!response.ok) {
                    return Promise.reject(response.status)
                } else {
                    return Promise.resolve(response.status)
                }
            } catch (err: any) {
            }
        }

        setLoading(true)
        await toast.promise(fn,
            {
                pending: "Saving new academic fee records...",
                success: "Successfully added new academic fee record",
                error: BaseErrMsg
            })
        setLoading(false)
    }

    const handleUpdateClassSubjectGroup = async () => {
        if (!academicFeeRecord?.academicTerm || !academicFeeRecord.academicYear || !academicFeeRecord.fullname || !academicFeeRecord.className || !academicFeeRecord.amount) {
            toast.info("Please complete all fields")
            return
        }
        // const { name, scoreType, ...editedChanges } = classSubjectGroupInfo
        // const newlyAddedClasses = classGroupSubjectFormFieldRef.current
        // const updateType = addToExistingSubjects ? "new" : "old"
        // const payload = addToExistingSubjects ? newlyAddedClasses.map(({ value }) => value) : editedChanges

        const fn = async () => {
            try {
                const response = await fetch(`/api/fees-records?query=${academicFeeRecord.id}`, {
                    method: "PATCH",
                    headers: { ...BaseRequestHeaders },
                    body: JSON.stringify({ academicFeeRecord })
                })
                if (!response.ok) {
                    return Promise.reject(response.status)
                } else {
                    return Promise.resolve(response.status)
                }
            } catch (err: any) {
            }
        }

        handleOnCloseModal()
        setLoading(true)
        await toast.promise(fn,
            {
                pending: "Updating class group subject...",
                success: "Successfully updated class group subjects",
                error: BaseErrMsg
            })
        setLoading(false)
    }


    const handleDeleteRecord = async () => {
        if (!academicFeeRecord.id) {
            toast.warning(BaseErrMsg)
            return
        }
        const fn = async () => {
            try {
                const response = await fetch(`/api/fees-record?query=${academicFeeRecord.id}`, {
                    method: "DELETE",
                    headers: { ...BaseRequestHeaders },
                    body: JSON.stringify({})
                })
                if (!response.ok) {
                    return Promise.reject(response.status)
                } else {
                    return Promise.resolve(response.status)
                }
            } catch (err: any) {
            }
        }

        handleOnCloseModal()
        setLoading(true)
        await toast.promise(fn,
            {
                pending: "Deleting academic fee record...",
                success: "Successfully deleted academic fee record",
                error: BaseErrMsg
            })
        setLoading(false)
    }

    return (
        <div className="lg:h-dvh h-auto overflow-auto scrollbar-hide">
            <section className="rounded-2xl bg-card p-6 md:p-8 shadow-sm ring-1 ring-border">
                <div className="flex flex-row justify-between items-center mb-4">
                    <h1 className="text-balance text-2xl font-semibold text-foreground">Academic Fees Records</h1>
                    <Button className="bg-brand cursor-pointer text-white" onPress={() => handleOpenModal("add")}>
                        <PlusCircle />
                        Record Payment
                    </Button>
                </div>

                <FeesRecordStatistics
                    data={allAcademicFeeRecords}
                    currentAcademicTerm={schoolSettings?.schoolSettings.currentTerm ?? ""}
                    currentAcademicYear={schoolSettings?.schoolSettings.academicYear ?? ""}
                />

                {!academicFeeRecord ? null :
                    <div>
                        <Input
                            value={feeRecordSearch}
                            onChange={(e) => setFeeRecordSearch(e.target.value.toLowerCase())}
                            startContent={<SearchIcon />}
                            placeholder="Filter records..."
                            className="w-48 border rounded-lg"
                            aria-label="Search"
                        />
                    </div>
                }

                <div className="mt-8">
                    <p className="mt-2 text-muted-foreground">All Academic Feeds Records ({allAcademicFeeRecords.length})</p>
                </div>

                <ul className="mt-6 divide-y divide-border">
                    {!academicRecordsFetched ?
                        <div className="flex flex-row ">
                            <Spinner size="sm" className="text-center" />
                            <p className="mx-4">Fetching academic fees records...</p>
                        </div>
                        :
                        allAcademicFeeRecords.length < 1 ? <p>No academic fees records available</p> :
                            allAcademicFeeRecords.map((item, index) => (
                                <li key={index} className="flex items-center gap-4 py-4">
                                    <div className="size-10 shrink-0 rounded-full bg-primary/10 grid place-items-center text-primary font-medium">
                                        {item.fullname.at(0)?.toUpperCase()}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center justify-between">
                                            <p className="truncate font-medium text-foreground">{item.fullname.toUpperCase()}</p>
                                            {/* <span className="text-xs text-muted-foreground">{t.studentCount}</span> */}
                                        </div>
                                        <p className="truncate text-sm text-muted-foreground">Total: {item.amount}</p>
                                    </div>
                                    <div className="flex flex-row justify-center items-center">
                                        <Button size="sm" className="color-brand-100" color="primary" onPress={() => handleOpenModal("update", item)}>
                                            <Edit />
                                        </Button>
                                        <Button size="sm" className="color-brand-100 mx-2" color="primary" onPress={() => handleOpenModal("delete", item)}>
                                            <TrashIcon />
                                        </Button>
                                        <Button size="sm" className="color-brand-100" color="primary" onPress={() => handleOpenModal("view", item)}>
                                            <EyeIcon />
                                        </Button>

                                    </div>

                                    {/* <div className="flex flex row justify-center items-center"> */}
                                    {/*     <Button className="color-brand-100" color="primary" onPress={() => handleOpenModal("view", item)}> */}
                                    {/*         <Edit /> */}
                                    {/*         View */}
                                    {/*     </Button> */}
                                    {/*     <Button className="color-brand-100 mx-4" color="primary" onPress={() => handleOpenModal("update", item)}> */}
                                    {/*         <EyeIcon /> */}
                                    {/*         Edit */}
                                    {/*     </Button> */}
                                    {/* </div> */}
                                </li>
                            ))}
                </ul>
            </section>

            <Modal isOpen={isOpen} size="lg" backdrop="opaque" placement="center" onOpenChange={onOpenChange} className={`overflow-y-auto h-auto max-h-[50rem] mx-4 scrollbar-hide`}>
                <ModalContent>
                    {(onClose) => (
                        <>
                            <ModalHeader className="flex flex-col bg-primary text-white">
                                {modalAction === "add" ? "Add New Record" : modalAction === "update" || modalAction === "view" ? `Record Info - ${academicFeeRecord?.fullname?.toUpperCase()}` : `Delete Record - ${academicFeeRecord?.amount}`}
                            </ModalHeader>
                            <Divider className="mb-2" />

                            <ModalBody className="">
                                {modalAction === "add" || modalAction === "update" ?
                                    <>
                                        <p className="font-semibold">Class</p>
                                        <div className="mx-4 gap-8 space-y-12">
                                            <Input
                                                value={studentSearch}
                                                onChange={(e) => setStudentSearch(e.target.value.toLowerCase())}
                                                startContent={<SearchIcon />}
                                                placeholder="Search students..."
                                                className="w-48 border rounded-lg"
                                                aria-label="Search"
                                            />
                                            <Select
                                                name="studentId"
                                                isRequired
                                                label="Student"
                                                labelPlacement="outside"
                                                placeholder="Select student"
                                                selectedKeys={[academicFeeRecord?.classId ?? ""]}
                                                value={academicFeeRecord?.classId}
                                                onChange={handleOnFormChange}
                                            >
                                                {filteredStudents.map((item) => (
                                                    <SelectItem key={item.id} textValue={`${item.surname} ${item.otherNames}`}>{item.surname} {item.otherNames}</SelectItem>
                                                ))}
                                            </Select>
                                        </div>

                                        <p className="font-semibold">Class</p>
                                        <div className="mx-4 gap-8 space-y-12">
                                            <Select
                                                name="currentClass"
                                                isRequired
                                                label="Student Class"
                                                labelPlacement="outside"
                                                placeholder="Select student class"
                                                selectedKeys={[academicFeeRecord?.classId ?? ""]}
                                                value={academicFeeRecord?.classId}
                                                onChange={handleOnFormChange}
                                            >
                                                {availableClasses.map((item) => (
                                                    <SelectItem key={item.id} textValue={`${item.name}`}>{item.name}</SelectItem>
                                                ))}
                                            </Select>
                                        </div>

                                        <p className="font-semibold">Academic Term</p>
                                        <div className="flex flex-col mx-4 gap-4 space-y-4 mb-4">
                                            <Select
                                                name="academicTerm"
                                                label="Academic Term"
                                                className=""
                                                labelPlacement="outside"
                                                placeholder="Select term"
                                                selectedKeys={new Set([schoolSettings?.schoolSettings?.currentTerm ?? ""])}
                                                onChange={handleOnFormChange}
                                            >
                                                <SelectItem key="1st">1st Term</SelectItem>
                                                <SelectItem key="2nd">2nd Term</SelectItem>
                                                <SelectItem key="3rd">3rd Term</SelectItem>
                                            </Select>

                                            <Select
                                                name="academicYear"
                                                label="Academic Year (i.e 2025/2026)"
                                                className=""
                                                labelPlacement="outside"
                                                placeholder="2025/2026"
                                                selectedKeys={[schoolSettings?.schoolSettings?.academicYear ?? ""]}
                                                onChange={handleOnFormChange}
                                            >
                                                {(schoolSettings?.schoolSettings.academicYearOptions ? schoolSettings.schoolSettings.academicYearOptions : []).map((item) => (
                                                    <SelectItem key={item}>{item}</SelectItem>
                                                ))}
                                            </Select>

                                            <NumberInput
                                                isRequired={true}
                                                label="amount"
                                                placeholder="200"
                                                minValue={0}
                                                value={academicFeeRecord.amount ?? 0}
                                                labelPlacement="outside"
                                                className="w-full"
                                                onChange={(e) => setAcademicFeeRecord(prev => ({ ...prev, amount: Number(e) ?? 0 }))}
                                            />

                                            <Separator />

                                            <Alert color="warning" title="Please save active changes before clicking on new subject" />
                                        </div>
                                    </>

                                    :

                                    modalAction === "view" ?
                                        <div>
                                            <div className="mb-4">
                                                <div className="flex flex-row justify-between items-center mb-4">
                                                    <h1 className="">Paid Amount: ({academicFeeRecord.amount})</h1>
                                                    <h1 className="">Academic Year: {academicFeeRecord.academicYear}</h1>
                                                    <h1 className="">Academic Term: {academicFeeRecord.academicTerm}</h1>
                                                </div>
                                                {/* {!classSubjectGroupInfo ? null : */}
                                                {/*     <p><b>Score Type</b>: {classSubjectGroupInfo.scoreType === "options" ? getSubjectGroupScoreOptions(classSubjectGroupInfo.name).map((item) => `${item},`) : "Number (%)"}</p> */}
                                                {/* } */}
                                            </div>
                                            <Divider />

                                            {/* <p className="mb-4 mt-4">Subjects List ({classSubjectGroupInfo.subjects?.length})</p> */}
                                            {/* {classSubjectGroupInfo.subjects?.map((item, index) => ( */}
                                            {/*     <Card key={item.id} className="w-full mb-4"> */}
                                            {/*         <CardHeader className="flex gap-3"> */}
                                            {/*             <BookText className="rounded-lg" color="gray" size={40} /> */}
                                            {/*             <div className="flex flex-col"> */}
                                            {/*                 <p className="text-md">{index + 1}. {capitalize(item.subjectName)}</p> */}
                                            {/*             </div> */}
                                            {/*         </CardHeader> */}
                                            {/*     </Card> */}
                                            {/**/}
                                            {/* ))} */}
                                        </div>

                                        : modalAction === "delete" ?
                                            <Card className="w-full">
                                                <CardHeader className="flex gap-3">
                                                    <BookText className="rounded-lg" color="gray" size={40} />
                                                    <div className="flex flex-col">
                                                        <p className="text-md">{academicFeeRecord.fullname.toUpperCase()}</p>
                                                    </div>
                                                </CardHeader>
                                                <Divider />
                                                <CardBody className="gap-4">
                                                    <h1 className="">Are you sure you want to delete this payment record?</h1>

                                                    <Button className="color-brand-100" color="primary" onPress={() => handleDeleteRecord}>
                                                        Delete Selected ({academicFeeRecord.fullname})
                                                    </Button>
                                                    {/* <Button className="color-brand-100" color="primary" onPress={() => handleDeleteClassSubjectGroup("all")}> */}
                                                    {/*     <Trash /> */}
                                                    {/*     Delete All */}
                                                    {/* </Button> */}
                                                </CardBody>
                                                <Divider />
                                            </Card>
                                            :
                                            null
                                }
                            </ModalBody>
                            {modalAction !== "delete" ?
                                <ModalFooter>
                                    <Button color="default" variant="flat" onPress={() => handleOnCloseModal()}>
                                        Close
                                    </Button>
                                    {modalAction === "add" ?
                                        <Button type="submit" color="primary" onPress={handleSaveAcademicFeesRecordItem}>
                                            Submit
                                        </Button>
                                        :
                                        <Button type="submit" color="primary" onPress={handleUpdateClassSubjectGroup}>
                                            Save Changes
                                        </Button>

                                    }
                                </ModalFooter>
                                : null}
                        </>
                    )}
                </ModalContent>
            </Modal>
        </div >
    )
}
