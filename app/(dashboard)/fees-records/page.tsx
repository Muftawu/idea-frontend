"use client"
import { PlusCircle, EyeIcon, Edit, BookText, TrashIcon } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { AcademicFeesRecordSchemaT, ClassSubjectGroupT, StudentSchemaT, SubjectStatsSchemaT } from "@/lib/schemas"
import { Input, Select, SelectItem, Button, Alert } from "@heroui/react";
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

export default function FeesRecord() {

    const { isOpen, onOpen, onClose, onOpenChange } = useDisclosure();
    const [loading, setLoading] = useState<boolean>(false)
    const [modalAction, setModalAction] = useState<"view" | "add" | "delete" | "update">("view")

    // new transition
    const [allStudents, setAllStudents] = useState<StudentSchemaT[]>([])

    // refs
    const allStudentsRef = useRef<StudentSchemaT[]>([])
    const allAcademicRecordsRef = useRef<AcademicFeesRecordSchemaT[]>([])

    // main records objects
    const [allAcademicFeeRecords, setAllAcademicFeeRecords] = useState<AcademicFeesRecordSchemaT[]>([])
    const [academicFeeRecord, setAcademicFeeRecord] = useState<AcademicFeesRecordSchemaT>()

    // booleans
    const [studentFetched, setStudentFetched] = useState<boolean>(false)
    const [academicRecordsFetched, setAcademicRecordsFetched] = useState<boolean>(false)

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

    // all academic fees record
    useEffect(() => {
        const fetchAllAcademicRecords = async () => {
            try {
                const response = await fetch(`/api/students?query=all`, {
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
        setAcademicFeeRecord({ ...academicFeeRecord, [e.target.name]: e.target.value })
    }


    const handleOpenModal = (action: typeof modalAction, item?: ClassSubjectGroupT) => {
        if (!action) return

        if (action !== "add") {
            if (!item) return
            setClassSubjectGroupInfo({ ...item })
            if (item?.scoreType === "options") {
                setSubjectCount(item?.subjects?.length ?? 1)
            }
        }
        setModalAction(action)
        onOpen()
    }

    const handleOnCloseModal = () => {
        setClassSubjectGroupInfo({
            name: "",
            scoreType: "",
            subjects: [],
        })
        onClose()
        setSubjectCount(0)
        setAddToExistingSubjects(false)
        setSubjectsToRemove([])
    }


    const handleSaveNewClassSubjectGroup = async () => {
        if (classGroupAlreadyExists) {
            toast.info("Class group already exists")
            setClassGroupAlreadyExists(false)
            return
        }
        const data = classGroupSubjectFormFieldRef.current
        const subjects = data.map(({ value }) => (value))
        const payload = { classSubjectGroupInfo, subjects }

        handleOnCloseModal()
        const fn = async () => {
            try {
                const response = await fetch("/api/class-subject-group", {
                    method: "POST",
                    headers: { ...BaseRequestHeaders },
                    body: JSON.stringify(payload)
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
                pending: "Adding new class group subjects",
                success: "Successfully added new class group subjects",
                error: BaseErrMsg
            })
        setLoading(false)
    }

    const handleUpdateClassSubjectGroup = async () => {
        if (classGroupAlreadyExists) {
            toast.info("Class group already exists")
            setClassGroupAlreadyExists(false)
            return
        }
        const { name, scoreType, ...editedChanges } = classSubjectGroupInfo
        const newlyAddedClasses = classGroupSubjectFormFieldRef.current
        const updateType = addToExistingSubjects ? "new" : "old"
        const payload = addToExistingSubjects ? newlyAddedClasses.map(({ value }) => value) : editedChanges

        const fn = async () => {
            try {
                const response = await fetch(`/api/class-subject-group?query=${classSubjectGroupInfo.id}`, {
                    method: "PATCH",
                    headers: { ...BaseRequestHeaders },
                    body: JSON.stringify({ updateType, payload })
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


    const handleDeleteClassSubjectGroup = async (deleteType: string) => {
        const fn = async () => {
            try {
                const response = await fetch(`/api/class-subject-group?query=${classSubjectGroupInfo.id}`, {
                    method: "DELETE",
                    headers: { ...BaseRequestHeaders },
                    body: JSON.stringify({ deleteType, subjectsToRemove })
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
                pending: "Deletign class group subject...",
                success: "Successfully deleted class group subjects",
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

                <FeesRecordStatistics data={subjectStats} />

                <div className="mt-8">
                    <p className="mt-2 text-muted-foreground">All Academic Feeds Records ({allClassSubjectGroups.length})</p>
                </div>

                <ul className="mt-6 divide-y divide-border">
                    {!classSubjectGroupsFetched ?
                        <div className="flex flex-row ">
                            <Spinner size="sm" className="text-center" />
                            <p className="mx-4">Fetching class subject groups...</p>
                        </div>
                        :
                        allClassSubjectGroups.length < 1 ? <p>No academic fees records available</p> :
                            allClassSubjectGroups.map((item, index) => (
                                <li key={index} className="flex items-center gap-4 py-4">
                                    <div className="size-10 shrink-0 rounded-full bg-primary/10 grid place-items-center text-primary font-medium">
                                        {item.name.at(0)?.toUpperCase()}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center justify-between">
                                            <p className="truncate font-medium text-foreground">{item.name.toUpperCase()}</p>
                                            {/* <span className="text-xs text-muted-foreground">{t.studentCount}</span> */}
                                        </div>
                                        <p className="truncate text-sm text-muted-foreground">Total: {item.subjects?.length}</p>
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
                                {modalAction === "add" ? "Add New Subject" : modalAction === "update" || modalAction === "view" ? `Class Group Info - ${classSubjectGroupInfo.name.toUpperCase()}` : `Delete Class Group Info - ${classSubjectGroupInfo.name.toUpperCase()}`}
                            </ModalHeader>
                            <Divider className="mb-2" />

                            <ModalBody className="">
                                {modalAction === "add" || modalAction === "update" ?
                                    <>
                                        <p className="font-semibold">Student Assigned Class</p>
                                        <div className="mx-4 gap-8 space-y-12">
                                            <Select
                                                name="currentClass"
                                                isRequired
                                                label="Student Class"
                                                labelPlacement="outside"
                                                placeholder="Select student class"
                                                selectedKeys={[studentInfo.currentClass?.id ?? ""]}
                                                value={studentInfo.currentClass.id}
                                                onChange={handleStudentInfoChange}
                                            >
                                                {availabelClasses.map((item) => (
                                                    <SelectItem key={item.id} textValue={`${item.name}`}>{item.name}</SelectItem>
                                                ))}
                                            </Select>
                                        </div>

                                        <p className="font-semibold">School Info</p>
                                        <div className="flex flex-col mx-4 gap-4 space-y-4 mb-4">
                                            <Select
                                                name="currentTerm"
                                                label="Current Term"
                                                className=""
                                                labelPlacement="outside"
                                                placeholder="Select current term"
                                                selectedKeys={new Set([schoolSettings.currentTerm])}
                                                onChange={handleOnSchoolSettingsFormChange}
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
                                                selectedKeys={[schoolSettings.academicYear ?? ""]}
                                                onChange={handleOnSchoolSettingsFormChange}
                                            >
                                                {schoolSettings.academicYearOptions?.map((item) => (
                                                    <SelectItem key={item}>{item}</SelectItem>
                                                ))}
                                            </Select>

                                            <NumberInput
                                                isRequired={true}
                                                label="Attendance"
                                                placeholder="55"
                                                minValue={0}
                                                value={schoolSettings.attendance ?? 0}
                                                labelPlacement="outside"
                                                className="w-full"
                                                onValueChange={(e) => setSchoolSettings({ ...schoolSettings, attendance: e })}
                                            />

                                            <Separator />

                                            {/* main option display area */}
                                            {classSubjectGroupInfo.scoreType !== null ?

                                                addToExistingSubjects ?
                                                    <>
                                                        {/* modalAction === "update" ? */}
                                                        {Array.from({ length: subjectCount }, (_, index) => (
                                                            <div className="flex flex-row justify-between items-center border shadow-md p-4 rounded-lg mb-4" key={index}>
                                                                <Input
                                                                    name={index.toString()}
                                                                    key={index}
                                                                    isRequired
                                                                    label={`Subject ${index + 1}`}
                                                                    labelPlacement="outside-top"
                                                                    placeholder="Enter Subject name"
                                                                    className="w-full"
                                                                    onChange={onChangeDynamicClassSubjectFormFieldChange}
                                                                />
                                                                <Button color="danger" className="cursor-pointer mx-2 mt-8" onPress={() => setSubjectCount(prev => prev - 1)}>Remove</Button>
                                                            </div>
                                                        ))}
                                                    </>
                                                    :
                                                    modalAction === "add" ?
                                                        Array.from({ length: subjectCount }, (_, index) => (
                                                            <div className="flex flex-row justify-between items-center border shadow-md p-4 rounded-lg mb-4" key={index}>
                                                                <Input
                                                                    name={index.toString()}
                                                                    key={index}
                                                                    isRequired
                                                                    label={`Subject ${index + 1}`}
                                                                    labelPlacement="outside-top"
                                                                    placeholder="Enter Subject name"
                                                                    className="w-full"
                                                                    onChange={onChangeDynamicClassSubjectFormFieldChange}
                                                                />
                                                                <Button color="danger" className="cursor-pointer mx-2 mt-8" onPress={() => setSubjectCount(prev => prev - 1)}>Remove</Button>
                                                            </div>
                                                        ))
                                                        :
                                                        classSubjectGroupInfo.subjects?.map((item, index) => (
                                                            <div className="flex flex-row justify-between items-center border shadow-md p-4 rounded-lg mb-4" key={index}>
                                                                <Input
                                                                    name={item.id}
                                                                    key={index}
                                                                    disabled={true}
                                                                    label={`Subject ${index + 1}`}
                                                                    labelPlacement="outside-top"
                                                                    placeholder="Enter Subject name"
                                                                    className="w-full"
                                                                    value={item.subjectName}
                                                                    onChange={onChangeDynamicClassSubjectFormFieldChange}
                                                                />
                                                                {/* <Button color="danger" className="cursor-pointer mx-2 mt-8" onPress={() => { removedSubjectsRef.current.push(item.id ?? "") }}>Delete</Button> */}
                                                            </div>
                                                        ))
                                                :
                                                <div>
                                                    <p>Number fields show up here</p>
                                                </div>
                                            }
                                            {addToExistingSubjects ? <Button className="cursor-pointer mt-4" onPress={() => setSubjectCount(prev => prev + 1)}>Add new subject</Button> :
                                                <Button className="cursor-pointer mt-4" onPress={() => handleOnClickAddNewSubjectButton()}>Add new subject</Button>
                                            }
                                            <Alert color="warning" title="Please save active changes before clicking on new subject" />
                                        </div>
                                    </>

                                    :

                                    modalAction === "view" ?
                                        <div>
                                            <div className="mb-4">
                                                <div className="flex flex-row justify-between items-center mb-4">
                                                    <h1 className="">Total: ({classSubjectGroupInfo.subjects?.length})</h1>
                                                    <h1 className="">Scoring Type: {classSubjectGroupInfo.scoreType}</h1>
                                                </div>
                                                {!classSubjectGroupInfo ? null :
                                                    <p><b>Score Type</b>: {classSubjectGroupInfo.scoreType === "options" ? getSubjectGroupScoreOptions(classSubjectGroupInfo.name).map((item) => `${item},`) : "Number (%)"}</p>
                                                }
                                            </div>
                                            <Divider />

                                            <p className="mb-4 mt-4">Subjects List ({classSubjectGroupInfo.subjects?.length})</p>
                                            {classSubjectGroupInfo.subjects?.map((item, index) => (
                                                <Card key={item.id} className="w-full mb-4">
                                                    <CardHeader className="flex gap-3">
                                                        <BookText className="rounded-lg" color="gray" size={40} />
                                                        <div className="flex flex-col">
                                                            <p className="text-md">{index + 1}. {capitalize(item.subjectName)}</p>
                                                        </div>
                                                    </CardHeader>
                                                </Card>

                                            ))}
                                        </div>

                                        : modalAction === "delete" ?
                                            <Card className="w-full">
                                                <CardHeader className="flex gap-3">
                                                    <BookText className="rounded-lg" color="gray" size={40} />
                                                    <div className="flex flex-col">
                                                        <p className="text-md">{classSubjectGroupInfo.name.toUpperCase()}</p>
                                                    </div>
                                                </CardHeader>
                                                <Divider />
                                                <CardBody className="gap-4">
                                                    <h1 className="">Are you sure you want to delete this class subject?</h1>
                                                    <Alert color="primary" title="You can use the confirm delete all button to delete the entire class group or use the remove buttons to remove single subjects" />
                                                    <p>Subject List</p>

                                                    {classSubjectGroupInfo.subjects?.map((item, index) => (
                                                        <Card key={item.id} className="w-full mb-4">
                                                            <CardHeader className="flex gap-3">
                                                                <BookText className="rounded-lg" color="gray" size={40} />
                                                                <div className="flex flex-row justify-between items-center">
                                                                    <p className="text-sm">{index + 1}. {capitalize(item.subjectName)}</p>
                                                                </div>

                                                                <Button variant="solid" color={subjectsToRemove.includes(item.id ?? "") ? "primary" : "default"}
                                                                    onPress={() => handleOnSelectClassGroupSubjectsToRemove(item?.id)}
                                                                >
                                                                    Remove
                                                                </Button>
                                                            </CardHeader>
                                                        </Card>

                                                    ))}

                                                    <Button className="color-brand-100" color="primary" onPress={() => handleDeleteClassSubjectGroup("selected")}>
                                                        Delete Selected ({subjectsToRemove.length})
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
                                        <Button type="submit" color="primary" onPress={handleSaveNewClassSubjectGroup}>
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
